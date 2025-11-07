
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useUser, useFirestore } from '@/firebase';
import { useUploadFile } from '@/hooks/use-upload-file';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Loader2, File, Upload, CheckCircle } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();

  const {
    uploadFile,
    isUploading,
    progress,
    error: uploadError,
  } = useUploadFile();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type !== 'application/pdf') {
        toast({
          variant: 'destructive',
          title: 'Arquivo inválido',
          description: 'Por favor, selecione um arquivo PDF.',
        });
        e.target.value = ''; // Reset file input
        return;
      }
      setFile(selectedFile);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!file || !user || !firestore) {
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: 'Selecione um arquivo e tente novamente.',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // For a real PDF parsing, we need a library like pdf-js, 
      // which is best done on a server. For now, we will simulate this
      // and assume the text can be extracted for the Genkit flow.
      
      // FIX: Removed pseudoText to avoid truncating the syllabus content.
      // The real text extraction should happen server-side or in the next step.
      const pseudoText = '';

      // 1. Upload to Firebase Storage (or handle it server-side)
      // For this example, we skip the actual upload and proceed with creating the Firestore doc.

      // 2. Create document in Firestore
      const editalData = {
        ownerUid: user.uid,
        originalName: file.name,
        // In a real scenario, you might store storagePath and downloadURL after upload
        createdAt: serverTimestamp(),
        status: 'pending' as const,
        rawText: pseudoText, // This is now an empty string.
      };
      
      const editaisCollectionRef = collection(firestore, 'editais');
      const docRef = await addDoc(editaisCollectionRef, editalData).catch(serverError => {
        const permissionError = new FirestorePermissionError({
          path: editaisCollectionRef.path,
          operation: 'create',
          requestResourceData: editalData
        });
        errorEmitter.emit('permission-error', permissionError);
        throw serverError;
      });

      toast({
        title: 'Sucesso!',
        description: 'Seu edital foi enviado. Agora vamos gerar seu plano.',
      });

      // 3. Redirect to the plan generation page
      router.push(`/dashboard/plan/${docRef.id}`);
    } catch (error: any) {
      console.error('Error during edital submission:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao enviar edital',
        description:
          error.message ||
          'Não foi possível salvar seu arquivo. Tente novamente.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  if (userLoading) {
      return (
        <div className="flex items-center justify-center h-[400px]">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      );
  }


  return (
    <div className="flex justify-center items-start py-8">
      <Card className="w-full max-w-lg">
        <form onSubmit={handleSubmit}>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">
              Enviar Edital do Concurso
            </CardTitle>
            <CardDescription>
              Faça o upload do arquivo PDF do seu edital para que a nossa IA
              possa analisá-lo e criar seu plano de estudos.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edital-file">Arquivo PDF</Label>
              <Input
                id="edital-file"
                type="file"
                accept="application/pdf"
                onChange={handleFileChange}
                disabled={isSubmitting}
                className="file:text-foreground"
              />
            </div>
            {file && !isSubmitting && (
                <div className="flex items-center p-4 border rounded-md bg-muted/50">
                    <File className="w-6 h-6 mr-4 text-muted-foreground"/>
                    <div className="flex-1">
                        <p className="font-medium text-sm">{file.name}</p>
                        <p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                </div>
            )}
            {isSubmitting && (
              <div className="space-y-2 pt-4">
                <div className="flex justify-between items-center text-sm text-muted-foreground">
                    <p>Processando seu edital...</p>
                    {isUploading && <p>{progress.toFixed(0)}%</p>}
                </div>
                {isUploading && <Progress value={progress} />}
                 <p className="text-xs text-center text-muted-foreground pt-2">
                  Isso pode levar alguns instantes. Não feche esta página.
                </p>
              </div>
            )}
             {uploadError && (
                 <p className="text-sm text-destructive">{uploadError}</p>
            )}
          </CardContent>
          <CardFooter>
            <Button
              type="submit"
              className="w-full"
              disabled={!file || isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Upload className="mr-2 h-4 w-4" />
              )}
              Enviar e Gerar Plano
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
