
'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, getDoc, updateDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useUser, useFirestore } from '@/firebase';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle, BrainCircuit, FileUp } from 'lucide-react';
import type { Edital, StudyPlan, UserProfile, StudyDay, DayBlock } from '@/lib/types';
import {
  generatePersonalizedStudyPlan,
  type GeneratePersonalizedStudyPlanInput,
} from '@/ai/flows/generate-personalized-study-plan';
import { structureSyllabus } from '@/ai/flows/structure-syllabus';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { parseISO } from 'date-fns';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { v4 as uuidv4 } from 'uuid';


enum PageState {
  Loading,
  Analyzing,
  DisplayingAnalysis,
  Generating,
  Error,
}

export default function PlanGenerationPage() {
  const { planId: editalId } = useParams();
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

  const [edital, setEdital] = useState<Edital | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [pageState, setPageState] = useState<PageState>(PageState.Loading);
  const [error, setError] = useState<string | null>(null);
  
  const handleFetchAndAnalyze = useCallback(async () => {
    if (!user || !firestore || !editalId) return;

    setPageState(PageState.Loading);
    setError(null);
    
    try {
      // 1. Fetch Edital and User Profile in parallel
      const editalRef = doc(firestore, 'editais', editalId as string);
      const userRef = doc(firestore, 'users', user.uid);

      const [editalSnap, userSnap] = await Promise.all([getDoc(editalRef), getDoc(userRef)]);

      // 2. Validate Edital
      if (!editalSnap.exists() || editalSnap.data().ownerUid !== user.uid) {
        setError('Edital não encontrado ou você não tem permissão para acessá-lo.');
        setPageState(PageState.Error);
        return;
      }
      const editalData = { id: editalSnap.id, ...editalSnap.data() } as Edital;
      
      // 3. Validate User Profile
      if (!userSnap.exists() || !userSnap.data().onboarding?.examDate) {
        toast({
          variant: 'destructive',
          title: 'Perfil incompleto',
          description: 'Por favor, complete seu perfil antes de gerar um plano.',
        });
        router.push('/onboarding');
        return;
      }
      const profileData = userSnap.data() as UserProfile;
      setUserProfile(profileData);
      
      // If a plan already exists for this user for this edital, redirect to the plan page
      if (profileData.planId) {
          const planRef = doc(firestore, 'plans', profileData.planId);
          const planSnap = await getDoc(planRef);
          if (planSnap.exists() && planSnap.data().editalId === editalId) {
             router.push('/dashboard/plan');
             return;
          }
      }

      setPageState(PageState.Analyzing);
      
      // 4. Analyze Syllabus if not already parsed
      let currentEdital = editalData;
      if (editalData.status !== 'parsed' || !editalData.subjects || editalData.subjects.length === 0) {
        const parsedSyllabus = await structureSyllabus({ 
            syllabusText: editalData.rawText || '',
            jobRole: profileData.onboarding?.jobRole 
        });
        
        const subjectsWithIds = parsedSyllabus.subjects.map(s => ({
            ...s,
            id: uuidv4(),
            topics: (s.topics || []).map(t => ({ ...t, id: uuidv4() }))
        }));

        const updatedEditalData: Partial<Edital> = {
            status: 'parsed',
            title: parsedSyllabus.title,
            subjects: subjectsWithIds,
        };

        if (parsedSyllabus.targetDate) {
            const parsedDate = parseISO(parsedSyllabus.targetDate);
            if (!isNaN(parsedDate.getTime())) {
                updatedEditalData.targetDate = parsedDate as any;
            }
        }
        
        await updateDoc(editalRef, updatedEditalData).catch(serverError => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({ path: editalRef.path, operation: 'update', requestResourceData: updatedEditalData }));
            throw serverError;
        });
        
        currentEdital = { ...currentEdital, ...updatedEditalData } as Edital;
      }

      setEdital(currentEdital);
      setPageState(PageState.DisplayingAnalysis);

    } catch (e: any) {
      console.error("Error during analysis phase:", e);
      setError(e.message || 'Ocorreu um erro ao analisar o edital.');
      setPageState(PageState.Error);
    }
  }, [editalId, user, userLoading, firestore, router, toast]);

  useEffect(() => {
    if (!userLoading && user && firestore) {
      handleFetchAndAnalyze();
    }
  }, [userLoading, user, firestore, handleFetchAndAnalyze]);


  const handleGeneratePlan = async () => {
    if (!edital || !userProfile || !userProfile.onboarding || !edital.subjects || !user || !firestore) {
        setError("Dados insuficientes para geração. Análise do edital ou perfil do usuário podem ter falhado.");
        setPageState(PageState.Error);
        return;
    }

    setPageState(PageState.Generating);
    setError(null);

    try {
        const planInput: GeneratePersonalizedStudyPlanInput = {
            editalStructure: {
              title: edital.title || 'Plano de Estudos',
              subjects: (edital.subjects || []).map(s => ({
                  id: s.id,
                  name: s.name,
                  weight: s.weight ?? null,
                  topics: (s.topics || []).map(t => ({
                  id: t.id,
                  title: t.title,
                  content: t.content || '',
                  estimatedMinutes: t.estimatedMinutes || 0
                  }))
              }))
            },
            ...userProfile.onboarding,
        };
        
        const planContent = await generatePersonalizedStudyPlan(planInput);

        if (!planContent || !planContent.weeks || planContent.weeks.length === 0) {
            throw new Error("A IA não conseguiu gerar um plano com os dados fornecidos.");
        }

        const allSubjects = edital.subjects || [];
        const allTopics = allSubjects.flatMap((s: any) => s.topics || []);

        const schedule: StudyDay[] = planContent.weeks.flatMap(week => 
            week.days.map(day => ({
                date: day.date,
                dayBlocks: day.dayBlocks.map((block): DayBlock => {
                    const subject = allSubjects.find((s: any) => s.name === block.subject);
                    const topic = allTopics.find((t: any) => t.title === block.topic);

                    return {
                        blockId: uuidv4(),
                        subject: block.subject,
                        topic: block.topic,
                        objectives: block.objectives,
                        durationMinutes: block.durationMinutes,
                        subjectId: subject?.id || '',
                        topicId: topic?.id || '',
                        status: 'pending',
                        notes: '',
                        difficulty: 0,
                    };
                })
            }))
        );

        const planData: Omit<StudyPlan, 'id' | 'createdAt' | 'updatedAt'> = {
            ownerUid: user.uid,
            editalId: edital.id,
            planTitle: planContent.planTitle,
            summary: planContent.summary,
            schedule: schedule,
            srsQueue: [], 
        };

        const plansCollectionRef = collection(firestore, 'plans');
        const planDocRef = await addDoc(plansCollectionRef, {
            ...planData,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        });
        
        const userDocRef = doc(firestore, 'users', user.uid);
        await updateDoc(userDocRef, { planId: planDocRef.id });

        toast({
            title: "Plano gerado com sucesso!",
            description: "Seu cronograma completo está pronto. Você será redirecionado.",
        });

        router.push('/dashboard/plan');

    } catch(e: any) {
        console.error("Client-side error during plan generation:", e);
        setError(e.message || "Ocorreu um erro ao gerar o plano. Tente novamente.");
        setPageState(PageState.Error);
    }
  };

  
  if (pageState === PageState.Loading) {
    return (
      <div className="flex justify-center items-center h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (pageState === PageState.Error) {
    return (
        <Card>
            <CardHeader><CardTitle className="text-destructive">Erro</CardTitle></CardHeader>
            <CardContent>
                <p>{error}</p>
                 <div className="mt-4">
                     <Button onClick={() => router.push(userProfile?.onboarding ? '/dashboard/upload' : '/onboarding')} variant="outline">
                        Voltar
                     </Button>
                </div>
            </CardContent>
        </Card>
    );
  }
  
  if (pageState === PageState.Analyzing) {
    return (
       <div className="flex justify-center items-start py-8">
        <Card className="w-full max-w-lg text-center">
            <CardHeader>
                <CardTitle className="font-headline text-2xl">Analisando Edital</CardTitle>
                <CardDescription>Aguarde enquanto nossa IA analisa e estrutura o conteúdo do seu edital.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
                 <Loader2 className="h-8 w-8 animate-spin text-primary" />
                 <p className="text-sm text-muted-foreground">Isso pode levar um minuto...</p>
            </CardContent>
        </Card>
    </div>
    )
  }

  if (pageState === PageState.Generating) {
    return (
       <div className="flex justify-center items-start py-8">
        <Card className="w-full max-w-lg text-center">
            <CardHeader>
                <CardTitle className="font-headline text-2xl">Gerando seu Plano</CardTitle>
                <CardDescription>A IA está montando seu cronograma de estudos personalizado. Aguarde um instante.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
                 <Loader2 className="h-8 w-8 animate-spin text-primary" />
                 <p className="text-sm text-muted-foreground">Isso pode levar alguns minutos. Não feche esta página.</p>
            </CardContent>
        </Card>
    </div>
    )
  }

  return (
    <div className="space-y-6">
        <Card className="w-full max-w-4xl mx-auto">
            <CardHeader>
                 <div className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                       <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                         <CheckCircle className="h-6 w-6 text-green-600" />
                       </div>
                    </div>
                    <div>
                        <CardTitle className="font-headline text-2xl">
                            Análise do Edital Concluída
                        </CardTitle>
                        <CardDescription>
                            Reunimos as matérias e tópicos para o cargo de <span className="font-medium text-foreground">{userProfile?.onboarding?.jobRole}</span>. Confira abaixo e, se estiver tudo certo, gere seu plano.
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <Accordion type="single" collapsible className="w-full" defaultValue="item-0">
                    {edital?.subjects?.map((subject, index) => (
                        <AccordionItem value={`item-${index}`} key={subject.id}>
                            <AccordionTrigger>
                                <div className="flex justify-between w-full pr-4 items-center">
                                    <span className="font-medium">{subject.name}</span>
                                    <span className="text-sm text-muted-foreground">{subject.topics?.length || 0} tópicos</span>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent>
                                <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                                    {subject.topics?.map(topic => (
                                        <li key={topic.id}>{topic.title}</li>
                                    ))}
                                </ul>
                            </AccordionContent>
                        </AccordionItem>
                    ))}
                </Accordion>
            </CardContent>
            <CardFooter className="flex-col sm:flex-row justify-end gap-4 bg-muted/50 p-4">
                 <Button
                    onClick={() => router.push('/dashboard/upload')}
                    variant="outline"
                 >
                    <FileUp className="mr-2"/>
                    Enviar Outro Edital
                 </Button>
                 <Button
                    onClick={handleGeneratePlan}
                    disabled={pageState === PageState.Generating}
                    size="lg"
                    >
                    <BrainCircuit className="mr-2"/>
                    Gerar Meu Plano Agora
                </Button>
            </CardFooter>
        </Card>
    </div>
  );
}

