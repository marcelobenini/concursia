
'use client';

import Link from 'next/link';
import {
  Book,
  Home,
  PanelLeft,
  Settings,
  Upload,
} from 'lucide-react';
import { usePathname } from 'next/navigation';

import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Header } from '@/components/Header';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/Logo';


export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const navItems = [
    { href: '/dashboard', icon: Home, label: 'Painel' },
    { href: '/dashboard/upload', icon: Upload, label: 'Enviar Edital' },
    { href: '/dashboard/plan', icon: Book, label: 'Meu Plano' },
    { href: '/dashboard/settings', icon: Settings, label: 'Configurações' },
  ];

  const renderNavItem = (item: typeof navItems[0], isSheet: boolean = false) => {
    const isActive = pathname === item.href;
    if (isSheet) {
       return (
         <Link
            key={item.href}
            href={item.href}
            className={cn("flex items-center gap-4 px-2.5 hover:text-foreground", isActive ? 'text-foreground' : 'text-muted-foreground')}
        >
            <item.icon className="h-5 w-5" />
            {item.label}
        </Link>
       )
    }

    return (
       <Tooltip key={item.href}>
        <TooltipTrigger asChild>
          <Link
            href={item.href}
            className={cn(
                "flex h-9 w-9 items-center justify-center rounded-lg transition-colors md:h-8 md:w-8",
                isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"
            )}
            aria-label={item.label}
          >
            <item.icon className="h-5 w-5" />
            <span className="sr-only">{item.label}</span>
          </Link>
        </TooltipTrigger>
        <TooltipContent side="right">{item.label}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
       <TooltipProvider>
        <aside className="fixed inset-y-0 left-0 z-10 hidden w-14 flex-col border-r bg-background sm:flex">
            <nav className="flex flex-col items-center gap-4 px-2 py-4">
            <Link
              href="/dashboard"
              className="group flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-lg font-semibold text-primary-foreground md:h-8 md:w-8 md:text-base"
            >
              <Book className="h-4 w-4 transition-all group-hover:scale-110" />
              <span className="sr-only">Concursia</span>
            </Link>
             {navItems.map(item => renderNavItem(item))}
            </nav>
        </aside>
        
        <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                <Sheet>
                    <SheetTrigger asChild>
                        <Button size="icon" variant="outline" className="sm:hidden">
                        <PanelLeft className="h-5 w-5" />
                        <span className="sr-only">Toggle Menu</span>
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="sm:max-w-xs">
                         <nav className="grid gap-6 text-lg font-medium">
                            <Logo />
                            {navItems.map(item => renderNavItem(item, true))}
                         </nav>
                    </SheetContent>
                </Sheet>
                <div className="flex-1" />
                <Header/>
            </header>
            <main className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8">
                {children}
            </main>
        </div>
       </TooltipProvider>
    </div>
  );
}
