'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useUser, useFirestore } from '@/firebase';
import { ArrowLeft, ArrowRight, Check, Loader2 } from 'lucide-react';
import { differenceInDays, parseISO } from 'date-fns';

import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import type { UserProfile } from '@/lib/types';
import { Label } from '@/components/ui/label';
import { FirestorePermissionError } from '@/firebase/errors';
import { errorEmitter } from '@/firebase/error-emitter';

const formSchema = z.object({
  name: z.string().min(2, 'Nome completo é obrigatório.'),
  onboarding: z.object({
      jobRole: z.string().min(3, "Cargo pretendido é obrigatório."),
      startDate: z.string().refine((val) => val, {
        message: "Data de início é obrigatória.",
      }),
      examDate: z.string().refine((val) => val, {
        message: "Data da prova é obrigatória.",
      }),
      hoursPerWeek: z.coerce.number().min(1, 'Deve ser pelo menos 1 hora.').max(100),
      studyStyle: z.enum(['video', 'text', 'mixed']),
      accessibility: z.object({
        tdah: z.boolean().default(false),
        dyslexia: z.boolean().default(false),
      }),
  }),
}).refine(data => {
    if (data.onboarding.startDate && data.onboarding.examDate) {
      return parseISO(data.onboarding.examDate) > parseISO(data.onboarding.startDate);
    }
    return true;
}, {
    message: "A data da prova deve ser posterior à data de início.",
    path: ["onboarding.examDate"],
}).refine(data => {
    if (data.onboarding.startDate && data.onboarding.examDate) {
      return differenceInDays(parseISO(data.onboarding.examDate), parseISO(data.onboarding.startDate)) >= 7;
    }
    return true;
}, {
    message: "O intervalo entre a data de início e a data da prova deve ser de pelo menos 7 dias.",
    path: ["onboarding.examDate"],
});


const studyStyles = [
    { id: 'text', label: 'Leitura' },
    { id: 'video', label: 'Vídeo' },
    { id: 'mixed', label: 'Misto (Vídeo e Leitura)' },
]

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const totalSteps = 3;

  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      onboarding: {
        jobRole: '',
        startDate: '',
        examDate: '',
        hoursPerWeek: 20,
        studyStyle: 'mixed',
        accessibility: {
          tdah: false,
          dyslexia: false,
        },
      },
    },
  });

  useEffect(() => {
    if (!userLoading && !user) {
      router.push('/login');
    }
     if (user && form.getValues('name') === '' && user.displayName) {
      form.setValue('name', user.displayName);
    }
  }, [user, userLoading, router, form]);


  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!user || !firestore) return;
    setIsSubmitting(true);
    
    const userProfileData = {
      name: values.name,
      email: user.email!,
      role: 'student' as const,
      onboarding: {
        ...values.onboarding
      }
    };
    
    try {
      const userRef = doc(firestore, 'users', user.uid);
      await setDoc(userRef, {
        ...userProfileData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }, { merge: true }).catch((serverError) => {
        const permissionError = new FirestorePermissionError({
          path: userRef.path,
          operation: 'write',
          requestResourceData: userProfileData,
        });
        errorEmitter.emit('permission-error', permissionError);
        throw serverError;
      });
      setStep(totalSteps);
    } catch (error) {
       console.error("Failed to save user profile:", error);
       toast({
        variant: "destructive",
        title: "Uh oh! Algo deu errado.",
        description: "Não foi possível salvar seu perfil. Tente novamente.",
      });
    } finally {
        setIsSubmitting(false);
    }
  };

  const nextStep = async () => {
    let fieldsToValidate: any[];
    if (step === 0) {
      fieldsToValidate = ['name', 'onboarding.startDate', 'onboarding.examDate'];
    } else if (step === 1) {
      fieldsToValidate = ['onboarding.jobRole'];
    }
    else {
      fieldsToValidate = [];
    }

    const isValid = await form.trigger(fieldsToValidate as any);
    if (isValid) {
      setStep((prev) => Math.min(prev + 1, totalSteps));
    }
  };

  const prevStep = () => {
    setStep((prev) => Math.max(prev - 1, 0));
  };
  
  if (userLoading || !user) {
      return (
        <div className="flex min-h-screen items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-secondary/50 p-4">
      <div className="absolute top-4 left-4">
        <Logo />
      </div>
      <Card className="w-full max-w-2xl">
        <FormProvider {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader>
              <Progress value={(step / totalSteps) * 100} className="mb-4" />
              {step < totalSteps && (
                <>
                  <CardTitle className="font-headline text-2xl">
                    {step === 0 && 'Vamos começar!'}
                    {step === 1 && 'Qual o seu objetivo?'}
                    {step === 2 && 'Seus hábitos e necessidades'}
                  </CardTitle>
                  <CardDescription>
                    {step === 0 &&
                      'Conte-nos um pouco sobre você e seus objetivos.'}
                    {step === 1 &&
                      'Saber o cargo nos ajuda a focar a análise do edital no que realmente importa para você.'}
                    {step === 2 &&
                      'Como você prefere estudar? Isso nos ajuda a personalizar seu plano.'}
                  </CardDescription>
                </>
              )}
            </CardHeader>
            <CardContent className="min-h-[350px]">
              {step === 0 && (
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    name="name"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Nome Completo</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Seu nome" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    name="onboarding.startDate"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Data de Início dos Estudos</FormLabel>
                        <FormControl>
                           <Input 
                             {...field} 
                             type="date" 
                            />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    name="onboarding.examDate"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Data da Prova</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            type="date" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}
              {step === 1 && (
                <div className="grid gap-4">
                    <FormField
                    name="onboarding.jobRole"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cargo Pretendido</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Ex: Especialista Legislativo – Nível III" />
                        </FormControl>
                         <p className="text-sm text-muted-foreground">
                            Se houver vários cargos no edital, a IA focará neste.
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}
              {step === 2 && (
                <div className="grid gap-6">
                 <FormField
                    name="onboarding.hoursPerWeek"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Quantas horas por semana você pode dedicar aos
                          estudos?
                        </FormLabel>
                        <FormControl>
                          <Input type="number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="onboarding.studyStyle"
                    render={({ field }) => (
                      <FormItem>
                        <div className="mb-4">
                            <FormLabel>
                                Qual seu estilo de aprendizado preferido?
                            </FormLabel>
                        </div>
                        <FormControl>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione um estilo" />
                            </SelectTrigger>
                            <SelectContent>
                              {studyStyles.map(style => (
                                <SelectItem key={style.id} value={style.id}>
                                    {style.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div>
                    <Label>Condições de acessibilidade (opcional)</Label>
                    <div className="space-y-2 pt-2">
                      <FormField
                        name="onboarding.accessibility.tdah"
                        control={form.control}
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>TDAH</FormLabel>
                            </div>
                          </FormItem>
                        )}
                      />
                      <FormField
                        name="onboarding.accessibility.dyslexia"
                        control={form.control}
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Dislexia</FormLabel>
                            </div>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>
              )}
              {step === totalSteps && (
                <div className="flex flex-col items-center justify-center text-center space-y-4 h-full">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-green-600">
                    <Check className="h-10 w-10" />
                  </div>
                  <h2 className="font-headline text-2xl font-bold">
                    Tudo pronto!
                  </h2>
                  <p className="text-muted-foreground max-w-md">
                    Seu perfil está completo. Agora você pode fazer o upload do
                    seu edital para gerarmos seu plano de estudos
                    personalizado.
                  </p>
                </div>
              )}
            </CardContent>
            <CardFooter className="flex justify-between">
              {step > 0 && step < totalSteps && (
                <Button type="button" variant="ghost" onClick={prevStep}>
                  <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
                </Button>
              )}
              <div className="flex-grow"></div>
              {step < totalSteps - 1 && (
                <Button type="button" onClick={nextStep}>
                  Avançar <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              )}
              {step === totalSteps - 1 && (
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                  Finalizar e Salvar
                </Button>
              )}
              {step === totalSteps && (
                <Button asChild>
                  <a href="/dashboard">Ir para o painel</a>
                </Button>
              )}
            </CardFooter>
          </form>
        </FormProvider>
      </Card>
    </div>
  );
}