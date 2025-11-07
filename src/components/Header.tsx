
'use client';

import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { useUser } from '@/firebase';
import { UserNav } from './UserNav';

export function Header() {
  const { user, loading } = useUser();

  return (
    <div className="flex items-center justify-end space-x-4">
      <nav className="flex items-center space-x-2">
        {loading ? null : user ? (
          <UserNav user={user} />
        ) : (
          <>
            <Button variant="ghost" asChild>
              <Link href="/login">Entrar</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">Criar Conta</Link>
            </Button>
          </>
        )}
      </nav>
    </div>
  );
}
