
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  doc,
  getDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Book,
  CalendarCheck,
  RefreshCw,
  Loader2,
} from 'lucide-react';

import { useUser, useFirestore } from '@/firebase';
import type { UserProfile, StudyPlan } from '@/lib/types';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useRouter } from 'next/navigation';
import { isSameDay, parseISO, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns';


// --- Main Plan Page Component ---
export default function PlanPage() {
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const [studyPlan, setStudyPlan] = useState<StudyPlan | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchPlan = async () => {
    if (!user || !firestore) return;

    setIsLoading(true);
    setError(null);

    try {
      const userDocRef = doc(firestore, 'users', user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        const profile = userDocSnap.data() as UserProfile;

        if (profile.planId) {
          const planDocRef = doc(firestore, 'plans', profile.planId);
          const planDocSnap = await getDoc(planDocRef);

          if (planDocSnap.exists()) {
            const planData = { id: planDocSnap.id, ...planDocSnap.data() } as StudyPlan;
            setStudyPlan(planData);
            
          } else {
            setError('Plano de estudos ativo não encontrado.');
            const userRef = doc(firestore, 'users', user.uid);
            updateDoc(userRef, { planId: null }).catch(serverError => {
               const permissionError = new FirestorePermissionError({
                  path: userRef.path,
                  operation: 'update',
                  requestResourceData: { planId: null }
              });
              errorEmitter.emit('permission-error', permissionError);
            });
          }
        }
      } else {
        setError('Perfil de usuário não encontrado.');
      }
    } catch (e: any) {
      console.error('Error fetching study plan:', e);
      setError('Ocorreu um erro ao buscar seu plano de estudos.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (!userLoading) {
      fetchPlan();
    }
  }, [user, firestore, userLoading]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchPlan();
  }

  if (isLoading || userLoading) {
    return (
      <div className="flex items-center justify-center h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <p className="ml-4">Carregando seu plano...</p>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-destructive">Erro</CardTitle>
        </CardHeader>
        <CardContent>
          <p>{error}</p>
        </CardContent>
      </Card>
    );
  }

  if (!studyPlan) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-dashed shadow-sm h-[400px]">
        <div className="flex flex-col items-center gap-4 text-center">
          <Book className="h-12 w-12 text-muted-foreground" />
          <h3 className="text-2xl font-bold tracking-tight font-headline">
            Você ainda não tem um plano ativo
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Parece que você ainda não gerou um plano de estudos, ou ele ainda está sendo processado.
          </p>
          <div className='flex gap-4'>
            <Button onClick={handleRefresh} disabled={isRefreshing}>
              <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              Verificar Novamente
            </Button>
            <Button asChild variant="secondary">
              <Link href="/dashboard/upload">Enviar Edital e Criar Plano</Link>
            </Button>
          </div>
           <p className="text-xs text-muted-foreground max-w-sm mt-2">
            A geração do plano pode levar alguns minutos.
          </p>
        </div>
      </div>
    );
  }

  const { planTitle, schedule } = studyPlan;
  
  // Group schedule by week
  const weeks: { weekStart: Date; days: any[] }[] = [];
  if (schedule && schedule.length > 0) {
    schedule.forEach(day => {
        const dayDate = parseISO(day.date);
        const weekStart = startOfWeek(dayDate, { weekStartsOn: 1 }); // Monday
        let week = weeks.find(w => isSameDay(w.weekStart, weekStart));
        if (!week) {
            week = { weekStart, days: [] };
            weeks.push(week);
        }
        week.days.push(day);
    });
    weeks.sort((a,b) => a.weekStart.getTime() - b.weekStart.getTime());
    weeks.forEach(w => w.days.sort((a,b) => parseISO(a.date).getTime() - parseISO(b.date).getTime()))
  }

  return (
    <div className="space-y-6">
        <Card>
            <CardHeader>
                <CardTitle className="font-headline text-3xl">{planTitle}</CardTitle>
            </CardHeader>
        </Card>

        <Tabs defaultValue="schedule" className="w-full">
            <TabsList className="grid w-full grid-cols-1">
                <TabsTrigger value="schedule"><CalendarCheck className="mr-2"/> Cronograma</TabsTrigger>
            </TabsList>

            <TabsContent value="schedule" className="mt-4">
                 <Card>
                    <CardHeader>
                      <div className="flex justify-between items-center">
                        <div>
                          <CardTitle>Cronograma de Estudos</CardTitle>
                          <CardDescription>Suas tarefas diárias para alcançar a aprovação.</CardDescription>
                        </div>
                         <Button onClick={handleRefresh} variant="outline" size="sm" disabled={isRefreshing}>
                            <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                            Atualizar
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                        <Accordion type="single" collapsible className="w-full" defaultValue="item-0">
                           {weeks?.map((week, weekIndex) => (
                                <AccordionItem value={`item-${weekIndex}`} key={weekIndex}>
                                     <AccordionTrigger>
                                       <div className="flex justify-between w-full pr-4">
                                           <span>Semana {weekIndex + 1}: {new Date(week.weekStart).toLocaleDateString('pt-BR', { timeZone: 'UTC', day: '2-digit', month: '2-digit' })}</span>
                                       </div>
                                    </AccordionTrigger>
                                    <AccordionContent>
                                        <Accordion type="single" collapsible className="w-full pl-4 border-l">
                                        {week.days.map((day, dayIndex) => (
                                             <AccordionItem value={`item-${weekIndex}-${dayIndex}`} key={dayIndex}>
                                                <AccordionTrigger>
                                                    <div className="flex justify-between w-full pr-4">
                                                        <span>{new Date(day.date).toLocaleDateString('pt-BR', { timeZone: 'UTC', weekday: 'long', day: '2-digit', month: '2-digit' })}</span>
                                                         <span className="text-muted-foreground text-sm font-normal">{day.dayBlocks.reduce((acc: any, b: any) => acc + b.durationMinutes, 0)} min</span>
                                                    </div>
                                                </AccordionTrigger>
                                                <AccordionContent>
                                                    <Table>
                                                        <TableHeader>
                                                            <TableRow>
                                                                <TableHead>Matéria</TableHead>
                                                                <TableHead>Tópico</TableHead>
                                                                <TableHead>Objetivo</TableHead>
                                                                <TableHead className="text-right">Duração</TableHead>
                                                            </TableRow>
                                                        </TableHeader>
                                                        <TableBody>
                                                            {day.dayBlocks.map((block: any, blockIndex: number) => (
                                                                <TableRow key={blockIndex}>
                                                                    <TableCell className="font-medium">{block.subject}</TableCell>
                                                                    <TableCell>{block.topic}</TableCell>
                                                                    <TableCell>{block.objectives}</TableCell>
                                                                    <TableCell className="text-right">{block.durationMinutes} min</TableCell>
                                                                </TableRow>
                                                            ))}
                                                        </TableBody>
                                                    </Table>
                                                </AccordionContent>
                                             </AccordionItem>
                                        ))}
                                        </Accordion>
                                    </AccordionContent>
                                </AccordionItem>
                           ))}
                        </Accordion>
                    </CardContent>
                </Card>
            </TabsContent>
        </Tabs>
    </div>
  );
}
