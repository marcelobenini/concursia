
'use client';

import { useState } from 'react';
import {
  getStorage,
  ref,
  uploadBytesResumable,
  getDownloadURL,
} from 'firebase/storage';
import { useFirebaseApp } from '@/firebase';
import { v4 as uuidv4 } from 'uuid';

export const useUploadFile = () => {
  const app = useFirebaseApp();
  const storage = getStorage(app);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const uploadFile = (file: File, basePath: string) => {
    return new Promise<{ downloadURL: string; storagePath: string }>(
      (resolve, reject) => {
        setIsUploading(true);
        setProgress(0);
        setError(null);

        const fileExtension = file.name.split('.').pop();
        const fileName = `${uuidv4()}.${fileExtension}`;
        const storagePath = `${basePath}/${fileName}`;
        const storageRef = ref(storage, storagePath);

        const uploadTask = uploadBytesResumable(storageRef, file);

        uploadTask.on(
          'state_changed',
          (snapshot) => {
            const currentProgress =
              (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            setProgress(currentProgress);
          },
          (error) => {
            console.error('Upload failed:', error);
            setError('Ocorreu um erro durante o upload. Tente novamente.');
            setIsUploading(false);
            reject(error);
          },
          async () => {
            try {
              const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
              setIsUploading(false);
              resolve({ downloadURL, storagePath });
            } catch (error) {
              console.error('Failed to get download URL:', error);
              setError('Não foi possível obter a URL do arquivo.');
              setIsUploading(false);
              reject(error);
            }
          }
        );
      }
    );
  };

  return { uploadFile, isUploading, progress, error };
};
