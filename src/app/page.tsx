
import Image from 'next/image';
import Link from 'next/link';
import {
  BookOpenCheck,
  BrainCircuit,
  FileText,
  Goal,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/Logo';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Header } from '@/components/Header';

export default function Home() {
  const heroImage = PlaceHolderImages.find(
    (image) => image.id === 'hero-background'
  );

  const features = [
    {
      icon: <BrainCircuit className="h-8 w-8 text-primary" />,
      title: 'Plano de Estudos com IA',
      description:
        'Nossa inteligência artificial analisa o edital e seu perfil para criar um cronograma de estudos otimizado.',
    },
    {
      icon: <FileText className="h-8 w-8 text-primary" />,
      title: 'Análise de Editais',
      description:
        'Faça o upload do edital em PDF e deixe que a nossa tecnologia extraia e organize todos os tópicos para você.',
    },
    {
      icon: <UserCheck className="h-8 w-8 text-primary" />,
      title: 'Totalmente Personalizado',
      description:
        'Seu plano leva em conta sua disponibilidade, estilo de aprendizado e nível de conhecimento em cada matéria.',
    },
    {
      icon: <Goal className="h-8 w-8 text-primary" />,
      title: 'Foco no que Importa',
      description:
        'Priorize os assuntos com maior peso e organize sua rotina para cobrir todo o conteúdo até a data da prova.',
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 max-w-screen-2xl items-center">
            <Logo />
            <div className="flex-1" />
            <Header />
        </div>
      </header>
      <main className="flex-1">
        <section className="relative w-full py-20 md:py-32 lg:py-40">
          <div className="container px-4 md:px-6">
            <div className="grid max-w-5xl mx-auto items-center gap-6 lg:grid-cols-2 lg:gap-12">
              <div className="space-y-6">
                <div className="inline-block rounded-lg bg-secondary px-3 py-1 text-sm text-secondary-foreground">
                  Powered by Gemini 2.5
                </div>
                <h1 className="font-headline text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl text-foreground">
                  Seu caminho para a aprovação começa aqui.
                </h1>
                <p className="max-w-[600px] text-muted-foreground md:text-xl">
                  Concursia transforma seu edital em um plano de estudos
                  inteligente e personalizado. Otimize seu tempo e estude com
                  foco total na sua aprovação.
                </p>
                <div className="flex flex-col gap-4 sm:flex-row">
                  <Button asChild size="lg">
                    <Link href="/signup">Começar Agora (Grátis)</Link>
                  </Button>
                  <Button asChild variant="outline" size="lg">
                    <Link href="/login">Já tenho conta</Link>
                  </Button>
                </div>
              </div>
              <div className="hidden lg:block">
                 <Image
                    src="https://picsum.photos/seed/concursia-hero/600/600"
                    alt="Pessoa estudando com um laptop"
                    width={600}
                    height={600}
                    className="mx-auto aspect-square overflow-hidden rounded-xl object-cover"
                    data-ai-hint="study laptop"
                  />
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="w-full py-20 md:py-32 bg-secondary/50">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <h2 className="font-headline text-3xl font-bold tracking-tighter sm:text-4xl text-foreground">
                  Como funciona?
                </h2>
                <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  Em três passos simples, você sai da estaca zero e começa a
                  estudar de forma inteligente.
                </p>
              </div>
            </div>
            <div className="mx-auto grid max-w-5xl items-start gap-12 py-12 lg:grid-cols-3">
              <div className="grid gap-4 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <UserCheck className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-bold font-headline">1. Crie seu Perfil</h3>
                <p className="text-muted-foreground">
                  Cadastre-se e responda algumas perguntas para entendermos seu
                  ritmo, suas metas e suas necessidades de aprendizado.
                </p>
              </div>
              <div className="grid gap-4 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <FileText className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-bold font-headline">2. Envie o Edital</h3>
                <p className="text-muted-foreground">
                  Faça o upload do edital do seu concurso em PDF. Nossa IA vai
                  ler, interpretar e organizar todo o conteúdo programático.
                </p>
              </div>
              <div className="grid gap-4 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <TrendingUp className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-bold font-headline">3. Receba seu Plano</h3>
                <p className="text-muted-foreground">
                  Receba um cronograma de estudos semanal, detalhado e
                  personalizado, pronto para você seguir e ser aprovado.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="w-full py-20 md:py-32">
          <div className="container grid items-center justify-center gap-4 px-4 text-center md:px-6">
            <div className="space-y-3">
              <h2 className="font-headline text-3xl font-bold tracking-tighter md:text-4xl">
                Ferramentas para sua Aprovação
              </h2>
              <p className="mx-auto max-w-[700px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                Tudo que você precisa para uma preparação completa e eficiente.
              </p>
            </div>
            <div className="mx-auto grid max-w-sm gap-8 pt-12 sm:max-w-4xl sm:grid-cols-2 md:gap-12 lg:max-w-5xl lg:grid-cols-2">
              {features.map((feature, index) => (
                <Card key={index} className="text-left">
                  <CardHeader className="flex flex-row items-center gap-4">
                    {feature.icon}
                    <CardTitle className="font-headline text-xl">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className="flex flex-col gap-2 sm:flex-row py-6 w-full shrink-0 items-center px-4 md:px-6 border-t">
        <div className="flex items-center gap-2">
          <Logo className="text-base" />
        </div>
        <p className="text-xs text-muted-foreground sm:ml-auto">
          &copy; {new Date().getFullYear()} Concursia. Todos os direitos reservados.
        </p>
      </footer>
    </div>
  );
}
