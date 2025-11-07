
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useUser, useFirestore } from '@/firebase';
import { doc, updateDoc, deleteDoc, getDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import type { UserProfile, StudyPlan } from '@/lib/types';
import { Loader2 } from 'lucide-react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


export default function SettingsPage() {
  const router = useRouter();
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleRedoOnboarding = () => {
    router.push('/onboarding');
  };

  const handleRegeneratePlan = async () => {
     if (!user || !firestore) return;
     try {
        const userRef = doc(firestore, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
            const userProfile = userSnap.data() as UserProfile;
            const planRef = doc(firestore, 'plans', userProfile.planId!);
            const planSnap = await getDoc(planRef);
            if (planSnap.exists()) {
                const plan = planSnap.data() as StudyPlan;
                router.push(`/dashboard/plan/${plan.editalId}`);
            } else {
                 toast({ variant: 'destructive', title: 'Erro', description: 'Plano de estudos ativo não encontrado.' });
            }
        }
     } catch (error) {
        toast({ variant: 'destructive', title: 'Erro', description: 'Não foi possível encontrar o edital original.' });
     }
  };

  const handleDeletePlan = async () => {
    if (!user || !firestore) {
      toast({ variant: 'destructive', title: 'Erro', description: 'Usuário não autenticado.' });
      return;
    }

    setIsDeleting(true);
    try {
      // 1. Get user profile to find active plan
      const userDocRef = doc(firestore, 'users', user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (!userDocSnap.exists()) {
        throw new Error("Perfil de usuário não encontrado.");
      }

      const userProfile = userDocSnap.data() as UserProfile;
      const activePlanId = userProfile.planId;

      if (!activePlanId) {
        toast({ title: 'Nenhum plano ativo para excluir.' });
        return;
      }
      
      // We are not deleting associated flashcards for now to keep the logic simple.
      // In a real app, you would also delete flashcards, sessions, etc.

      // 2. Delete the study plan
      const planDocRef = doc(firestore, 'plans', activePlanId);
      await deleteDoc(planDocRef).catch(serverError => {
        const permissionError = new FirestorePermissionError({
            path: planDocRef.path,
            operation: 'delete',
        });
        errorEmitter.emit('permission-error', permissionError);
        throw serverError;
      });

      // 3. Update user profile to remove active plan reference
      await updateDoc(userDocRef, {
        planId: null
      }).catch(serverError => {
         const permissionError = new FirestorePermissionError({
            path: userDocRef.path,
            operation: 'update',
            requestResourceData: { planId: null }
        });
        errorEmitter.emit('permission-error', permissionError);
        throw serverError;
      });

      toast({
        title: 'Plano Excluído!',
        description: 'Seu plano de estudos foi excluído com sucesso.',
      });

      router.refresh();

    } catch (error: any) {
      console.error('Error deleting plan:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao excluir plano',
        description: error.message || 'Não foi possível concluir a operação.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="grid gap-6">
        <Card>
            <CardHeader>
                <CardTitle>Configurações Gerais</CardTitle>
                <CardDescription>
                Gerencie seu perfil e suas preferências.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Button onClick={handleRedoOnboarding}>
                 Editar Perfil e Preferências
                </Button>
                <p className="text-sm text-muted-foreground mt-2">
                    Clique aqui para refazer o onboarding e atualizar suas metas, disponibilidade e preferências de estudo.
                </p>
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                <CardTitle>Gerenciamento do Plano</CardTitle>
                <CardDescription>
                 Ações relacionadas ao seu plano de estudos atual.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <div>
                    <Button onClick={handleRegeneratePlan} variant="outline" disabled={userLoading}>
                        Regenerar Plano
                    </Button>
                    <p className="text-sm text-muted-foreground mt-2">
                        Gere um novo plano de estudos a partir do mesmo edital, usando suas preferências mais recentes.
                    </p>
                </div>
                 <div>
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" disabled={isDeleting || userLoading}>
                                {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Excluir Plano Ativo
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                            <AlertDialogTitle>Você tem certeza absoluta?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Essa ação não pode ser desfeita. Isso excluirá permanentemente seu plano de estudos, mas não seu edital original.
                            </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDeletePlan} className="bg-destructive hover:bg-destructive/90">
                                Sim, excluir plano
                            </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                    <p className="text-sm text-muted-foreground mt-2">
                       Remove seu plano de estudos atual. Você poderá gerar um novo a partir de um edital.
                    </p>
                </div>
            </CardContent>
        </Card>
    </div>
  );
}
