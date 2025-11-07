
'use client';

import { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FilePlus, Loader2, CalendarClock } from 'lucide-react';
import Link from 'next/link';
import { useUser, useFirestore } from '@/firebase';
import { doc, getDoc } from 'firebase/firestore';
import type { UserProfile } from '@/lib/types';
import { differenceInDays, parseISO } from 'date-fns';

export default function Dashboard() {
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  useEffect(() => {
    async function fetchUserProfile() {
      if (user && firestore) {
        const userDocRef = doc(firestore, 'users', user.uid);
        try {
          const docSnap = await getDoc(userDocRef);
          if (docSnap.exists()) {
            setUserProfile(docSnap.data() as UserProfile);
          } else {
            console.log('No such document!');
          }
        } catch (error) {
          console.error('Error fetching user profile:', error);
        } finally {
          setLoadingProfile(false);
        }
      }
    }

    if (!userLoading) {
      fetchUserProfile();
    }
  }, [user, firestore, userLoading]);

  const isLoading = userLoading || loadingProfile;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  
  const hasStudyPlan = userProfile?.planId;
  const examDate = userProfile?.onboarding?.examDate;
  const daysRemaining = examDate ? differenceInDays(parseISO(examDate), new Date()) : null;

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Plano de Estudos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{hasStudyPlan ? 'Ativo' : 'Nenhum'}</div>
            <p className="text-xs text-muted-foreground">
              {hasStudyPlan ? 'Continue focado!' : 'Crie um plano para começar'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Progresso Semanal</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0%</div>
            <p className="text-xs text-muted-foreground">
              Meta de {userProfile?.onboarding?.hoursPerWeek ? userProfile.onboarding.hoursPerWeek : 0} horas
            </p>
          </CardContent>
        </Card>
        {hasStudyPlan && daysRemaining !== null && (
           <Card>
           <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
             <CardTitle className="text-sm font-medium">Contagem Regressiva</CardTitle>
             <CalendarClock className="h-4 w-4 text-muted-foreground" />
           </CardHeader>
           <CardContent>
             <div className="text-2xl font-bold">
                {daysRemaining > 0 ? `${daysRemaining} dias` : 'Prova Hoje!'}
             </div>
             <p className="text-xs text-muted-foreground">
                {daysRemaining > 0 ? `Restantes até a prova em ${new Date(examDate!).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}` : "Boa sorte!"}
             </p>
           </CardContent>
         </Card>
        )}
      </div>
      {hasStudyPlan ? (
         <Card className="mt-8">
            <CardHeader>
                <CardTitle className="font-headline">Seu Plano de Estudos</CardTitle>
                <CardDescription>Aqui está seu plano de estudos personalizado. Você pode vê-lo em detalhes na página "Meu Plano".</CardDescription>
            </CardHeader>
            <CardContent>
                <p>O conteúdo do plano de estudos aparecerá aqui...</p>
                <Button asChild className="mt-4">
                    <Link href="/dashboard/plan">Ver Plano Completo</Link>
                </Button>
            </CardContent>
        </Card>
      ) : (
        <div className="mt-8 flex items-center justify-center rounded-lg border border-dashed shadow-sm h-[400px]">
          <div className="flex flex-col items-center gap-4 text-center">
            <FilePlus className="h-12 w-12 text-muted-foreground" />
            <h3 className="text-2xl font-bold tracking-tight font-headline">
              Nenhum plano de estudos encontrado
            </h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              Você ainda não tem um plano de estudos. Comece enviando o edital do seu concurso para gerar um plano personalizado.
            </p>
            <Button asChild>
              <Link href="/dashboard/upload">Enviar Edital</Link>
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
