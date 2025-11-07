
export type SecurityRuleContext = {
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete' | 'write';
  requestResourceData?: any;
};

function getFirebaseUser(auth: any) {
  if (!auth) {
    return null;
  }
  // The `currentUser` object from Firebase Auth has the user info directly on it.
  // The previous implementation incorrectly expected a `token` sub-object.
  const {
    uid,
    email,
    email_verified,
    phone_number,
    displayName: name,
    photoURL: picture,
    providerData,
  } = auth;

  // Find the main sign-in provider
  const signInProvider = providerData.length > 0 ? providerData[0].providerId : 'custom';
  
  // Reconstruct a simplified token-like structure for consistent logging
  return {
    uid,
    token: {
      name,
      picture,
      email,
      email_verified,
      phone_number,
      firebase: {
        identities: providerData.reduce((acc: any, p: any) => {
            if (p.providerId) {
                acc[p.providerId] = [p.uid];
            }
            return acc;
        }, {}),
        sign_in_provider: signInProvider,
      },
    },
  };
}

export class FirestorePermissionError extends Error {
  public readonly context: SecurityRuleContext;
  constructor(context: SecurityRuleContext) {
    const { path, operation } = context;
    const message = `FirestoreError: Missing or insufficient permissions: The following request was denied by Firestore Security Rules:
{
  "auth": ${JSON.stringify(getFirebaseUser((window as any).concursiaFirebase?.auth?.currentUser), null, 2)},
  "method": "${operation}",
  "path": "/databases/(default)/documents${path.startsWith('/') ? '' : '/'}${path}"
}`;
    super(message);
    this.name = 'FirestorePermissionError';
    this.context = context;
  }
}
