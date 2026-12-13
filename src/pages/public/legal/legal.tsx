import type { ReactNode } from "react";
import { useLang } from "@/hooks";

const CONTACT = "geral@expressers.ao";

const Mail = () => (
  <a className="underline" href={`mailto:${CONTACT}`}>
    {CONTACT}
  </a>
);

interface LegalCopy {
  updatedLabel: string;
  updated: string;
  title: string;
  intro: string;
  sections: Array<{ heading: string; body: ReactNode }>;
}

function LegalPage({ copy }: { copy: LegalCopy }) {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 pb-24 pt-28 sm:px-8 md:pt-36">
      <header className="space-y-3 border-b border-border pb-8">
        <h1 className="text-[2.25rem] font-semibold leading-[1.1] tracking-[-0.03em]">{copy.title}</h1>
        <p className="text-sm text-muted-foreground">
          {copy.updatedLabel}: {copy.updated}
        </p>
        <p className="text-base text-muted-foreground text-pretty">{copy.intro}</p>
      </header>
      <div className="space-y-8 pt-8 text-[0.9375rem] leading-7 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:tracking-tight [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1">
        {copy.sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            {section.body}
          </section>
        ))}
      </div>
    </article>
  );
}

const PRIVACY: Record<"pt" | "en", LegalCopy> = {
  pt: {
    updatedLabel: "Última actualização",
    updated: "13 de Dezembro de 2026",
    title: "Política de Privacidade",
    intro:
      "Explicamos que dados o ExpressQR trata, para quê, durante quanto tempo e que direitos tem. O ExpressQR é um serviço da Expressers (expressers.ao), em Luanda, Angola.",
    sections: [
      {
        heading: "1. Responsável pelo tratamento",
        body: (
          <p>
            A Expressers é responsável pelos dados pessoais tratados no ExpressQR, nos termos da Lei n.º 22/11, de 17 de
            Junho (Lei da Protecção de Dados Pessoais). Contacto: <Mail />.
          </p>
        ),
      },
      {
        heading: "2. Que dados tratamos",
        body: (
          <>
            <ul>
              <li>Conta: nome, email, telefone (opcional), foto de perfil (opcional), idioma preferido e senha guardada só em forma cifrada (hash).</li>
              <li>Login com Google: nome, email e identificador da conta Google. Não recebemos a sua senha do Google.</li>
              <li>Conteúdo dos códigos QR que cria (links, textos, dados de Wi-Fi, contactos, eventos, ficheiros carregados) e o design escolhido.</li>
              <li>
                Leituras dos códigos QR dinâmicos: data e hora, tipo de dispositivo e navegador, origem, e uma localização aproximada
                (país, região e cidade) obtida a partir do endereço IP. O endereço IP é truncado antes de ser guardado (IPv4 /24,
                IPv6 /48): nunca guardamos o endereço completo de quem lê.
              </li>
              <li>Pagamentos: plano, valor, estado e referência. Não guardamos dados de cartão: os cartões são tratados pelos processadores de pagamento.</li>
              <li>Estatísticas de utilização do site (páginas visitadas, tipo de dispositivo, país), através do Google Analytics.</li>
              <li>Registos técnicos e de segurança (por exemplo, tentativas de login), para proteger o serviço.</li>
            </ul>
            <p>O gerador sem conta da página inicial não guarda o conteúdo dos códigos QR no servidor.</p>
          </>
        ),
      },
      {
        heading: "3. Para que usamos os dados",
        body: (
          <>
            <ul>
              <li>Prestar o serviço: criar, guardar, redireccionar e mostrar estatísticas dos seus códigos QR.</li>
              <li>Gerir a conta e o plano, processar pagamentos e enviar emails de serviço (confirmação, recuperação de senha, avisos de plano e de segurança).</li>
              <li>Perceber como o site é usado, para o melhorar.</li>
              <li>Prevenir abusos, fraude e utilizações ilícitas, e cumprir obrigações legais.</li>
            </ul>
            <p>Não vendemos dados pessoais nem os usamos para publicidade.</p>
          </>
        ),
      },
      {
        heading: "4. Durante quanto tempo",
        body: (
          <ul>
            <li>Dados da conta, códigos QR e ficheiros: enquanto a conta existir. Ao eliminar a conta, são apagados de imediato.</li>
            <li>Leituras: 7 dias no plano Free, 30 dias no Pro e 60 dias no Premium. Depois disso são apagadas automaticamente.</li>
            <li>Registos de pagamento: o tempo exigido pela lei fiscal e comercial.</li>
            <li>Registos de segurança e notificações: por um período limitado, apenas o necessário para proteger o serviço.</li>
          </ul>
        ),
      },
      {
        heading: "5. Com quem partilhamos",
        body: (
          <>
            <p>Usamos fornecedores que tratam dados apenas em nosso nome e para prestar o serviço:</p>
            <ul>
              <li>Alojamento da aplicação, da base de dados e dos ficheiros em servidor virtual dedicado (VPS).</li>
              <li>Vercel (entrega do site e redireccionamento dos códigos QR).</li>
              <li>Resend (envio de emails de serviço).</li>
              <li>kursiPay e os seus parceiros (processamento de pagamentos).</li>
              <li>Google (login com Google, se o usar, e Google Analytics).</li>
              <li>Cloudflare (DNS).</li>
            </ul>
            <p>Alguns destes fornecedores podem tratar dados fora de Angola, com as garantias adequadas.</p>
          </>
        ),
      },
      {
        heading: "6. Os seus direitos",
        body: (
          <p>
            Pode aceder, rectificar e eliminar os seus dados, e opor-se ao tratamento. Grande parte faz-se na própria conta
            (perfil, idioma, mudança de email, eliminação da conta). Para o resto, escreva para <Mail />. Pode também
            apresentar queixa à Agência de Protecção de Dados (APD).
          </p>
        ),
      },
      {
        heading: "7. Segurança",
        body: (
          <p>
            Ligações cifradas (HTTPS), senhas guardadas com hash, sessões que podem ser terminadas, limites contra tentativas
            repetidas e cópias de segurança da base de dados. Nenhum sistema é infalível: se detectarmos uma violação que o
            afecte, avisamos.
          </p>
        ),
      },
      {
        heading: "8. Alterações",
        body: <p>Se esta política mudar de forma relevante, avisamos por email ou no próprio serviço.</p>,
      },
    ],
  },
  en: {
    updatedLabel: "Last updated",
    updated: "13 December 2026",
    title: "Privacy Policy",
    intro:
      "This explains what data ExpressQR processes, why, for how long, and your rights. ExpressQR is a service of Expressers (expressers.ao), based in Luanda, Angola.",
    sections: [
      {
        heading: "1. Data controller",
        body: (
          <p>
            Expressers is responsible for the personal data processed in ExpressQR, under Angolan Law no. 22/11 of 17 June
            (Personal Data Protection Law). Contact: <Mail />.
          </p>
        ),
      },
      {
        heading: "2. What data we process",
        body: (
          <>
            <ul>
              <li>Account: name, email, phone (optional), profile photo (optional), preferred language, and a password stored only in hashed form.</li>
              <li>Sign in with Google: name, email and Google account identifier. We never receive your Google password.</li>
              <li>The content of the QR codes you create (links, text, Wi-Fi details, contacts, events, uploaded files) and the chosen design.</li>
              <li>
                Dynamic QR scans: date and time, device and browser type, referrer, and an approximate location (country,
                region and city) derived from the IP address. The IP address is truncated before it is stored (IPv4 /24,
                IPv6 /48): we never keep the full address of whoever scans.
              </li>
              <li>Payments: plan, amount, status and reference. We do not store card details: cards are handled by the payment processors.</li>
              <li>Website usage statistics (pages visited, device type, country), through Google Analytics.</li>
              <li>Technical and security logs (for example, sign-in attempts), to protect the service.</li>
            </ul>
            <p>The no-account generator on the home page does not store QR code content on the server.</p>
          </>
        ),
      },
      {
        heading: "3. Why we use it",
        body: (
          <>
            <ul>
              <li>To provide the service: create, store, redirect and show statistics for your QR codes.</li>
              <li>To manage your account and plan, process payments and send service emails (confirmation, password recovery, plan and security notices).</li>
              <li>To understand how the website is used, so we can improve it.</li>
              <li>To prevent abuse, fraud and unlawful use, and to meet legal obligations.</li>
            </ul>
            <p>We do not sell personal data or use it for advertising.</p>
          </>
        ),
      },
      {
        heading: "4. How long we keep it",
        body: (
          <ul>
            <li>Account data, QR codes and files: while the account exists. They are deleted immediately when you delete the account.</li>
            <li>Scans: 7 days on Free, 30 days on Pro and 60 days on Premium. After that they are deleted automatically.</li>
            <li>Payment records: for as long as tax and commercial law requires.</li>
            <li>Security logs and notifications: for a limited period, only as long as needed to protect the service.</li>
          </ul>
        ),
      },
      {
        heading: "5. Who we share it with",
        body: (
          <>
            <p>We use providers that process data only on our behalf and to deliver the service:</p>
            <ul>
              <li>Hosting of the application, database and files on a dedicated virtual server (VPS).</li>
              <li>Vercel (website delivery and QR code redirection).</li>
              <li>Resend (service emails).</li>
              <li>kursiPay and its partners (payment processing).</li>
              <li>Google (Sign in with Google, if you use it, and Google Analytics).</li>
              <li>Cloudflare (DNS).</li>
            </ul>
            <p>Some of these providers may process data outside Angola, with appropriate safeguards.</p>
          </>
        ),
      },
      {
        heading: "6. Your rights",
        body: (
          <p>
            You can access, correct and delete your data, and object to its processing. Most of this can be done in your
            account (profile, language, email change, account deletion). For anything else, write to <Mail />. You may also
            lodge a complaint with the Angolan Data Protection Agency (APD).
          </p>
        ),
      },
      {
        heading: "7. Security",
        body: (
          <p>
            Encrypted connections (HTTPS), hashed passwords, sessions that can be revoked, limits on repeated attempts and
            database backups. No system is infallible: if we detect a breach that affects you, we will tell you.
          </p>
        ),
      },
      {
        heading: "8. Changes",
        body: <p>If this policy changes in a meaningful way, we will let you know by email or in the service.</p>,
      },
    ],
  },
};

const TERMS: Record<"pt" | "en", LegalCopy> = {
  pt: {
    updatedLabel: "Última actualização",
    updated: "13 de Dezembro de 2026",
    title: "Termos de Utilização",
    intro:
      "Estas são as regras de utilização do ExpressQR, um serviço da Expressers (expressers.ao). Ao usar o serviço, aceita estes termos.",
    sections: [
      {
        heading: "1. O serviço",
        body: (
          <p>
            O ExpressQR permite criar códigos QR estáticos e dinâmicos, incluindo códigos QR para ficheiros, personalizar o seu
            design, organizá-los e ver estatísticas de leitura, de acordo com o plano activo (Free, Pro ou Premium).
          </p>
        ),
      },
      {
        heading: "2. Conta",
        body: (
          <ul>
            <li>Deve dar dados verdadeiros e manter a senha em segurança. É responsável pelo que for feito com a sua conta.</li>
            <li>Pode eliminar a conta a qualquer momento nas definições.</li>
          </ul>
        ),
      },
      {
        heading: "3. Utilização aceitável",
        body: (
          <>
            <p>Não pode usar o ExpressQR para:</p>
            <ul>
              <li>phishing, burlas, malware ou qualquer conteúdo que engane quem lê o código QR;</li>
              <li>conteúdo ilegal, que viole direitos de terceiros ou que incite ao ódio ou à violência;</li>
              <li>carregar ficheiros que não tem direito de partilhar;</li>
              <li>spam, ou para contornar limites técnicos e de plano do serviço.</li>
            </ul>
            <p>Podemos desactivar códigos QR, remover ficheiros ou suspender contas que violem estas regras, quando possível com aviso prévio.</p>
          </>
        ),
      },
      {
        heading: "4. Planos e pagamentos",
        body: (
          <ul>
            <li>O plano Free é gratuito, com os limites indicados na página de planos.</li>
            <li>
              Os planos Pro e Premium são pagos por período mensal ou anual, ao preço indicado na página de planos no momento
              da compra, e activados depois da confirmação do pagamento.
            </li>
            <li>Promoções valem apenas nas condições e datas anunciadas.</li>
            <li>
              Quando um plano pago termina sem renovação, a conta passa para o Free. Os códigos QR existentes continuam
              guardados, mas aplicam-se os limites do Free, incluindo o histórico de leituras.
            </li>
          </ul>
        ),
      },
      {
        heading: "5. Os seus conteúdos",
        body: (
          <p>
            O conteúdo dos seus códigos QR e os ficheiros que carrega são seus. Concede-nos apenas a autorização necessária para
            os guardar, mostrar e redireccionar enquanto presta o serviço.
          </p>
        ),
      },
      {
        heading: "6. Disponibilidade e responsabilidade",
        body: (
          <p>
            Trabalhamos para manter o serviço sempre disponível, mas podem existir interrupções por manutenção ou falhas. Na
            medida permitida por lei, não respondemos por danos indirectos resultantes do uso ou da indisponibilidade do
            serviço. Os códigos QR estáticos continuam a funcionar sem o ExpressQR; os dinâmicos e os de ficheiros dependem do
            serviço.
          </p>
        ),
      },
      {
        heading: "7. Alterações e lei aplicável",
        body: (
          <p>
            Podemos actualizar estes termos e avisaremos de mudanças relevantes. Aplica-se a lei angolana. Dúvidas: <Mail />.
          </p>
        ),
      },
    ],
  },
  en: {
    updatedLabel: "Last updated",
    updated: "13 December 2026",
    title: "Terms of Use",
    intro:
      "These are the rules for using ExpressQR, a service of Expressers (expressers.ao). By using the service, you accept these terms.",
    sections: [
      {
        heading: "1. The service",
        body: (
          <p>
            ExpressQR lets you create static and dynamic QR codes, including QR codes for files, customise their design,
            organise them and see scan statistics, according to your active plan (Free, Pro or Premium).
          </p>
        ),
      },
      {
        heading: "2. Account",
        body: (
          <ul>
            <li>You must provide accurate details and keep your password safe. You are responsible for what is done with your account.</li>
            <li>You can delete your account at any time in the settings.</li>
          </ul>
        ),
      },
      {
        heading: "3. Acceptable use",
        body: (
          <>
            <p>You may not use ExpressQR for:</p>
            <ul>
              <li>phishing, scams, malware or any content that misleads whoever scans the QR;</li>
              <li>illegal content, content that infringes third-party rights or incites hatred or violence;</li>
              <li>uploading files you have no right to share;</li>
              <li>spam, or to get around the service's technical and plan limits.</li>
            </ul>
            <p>We may disable QR codes, remove files or suspend accounts that break these rules, with prior notice where possible.</p>
          </>
        ),
      },
      {
        heading: "4. Plans and payments",
        body: (
          <ul>
            <li>The Free plan costs nothing, with the limits shown on the plans page.</li>
            <li>
              Pro and Premium are paid monthly or yearly, at the price shown on the plans page at the time of purchase, and are
              activated once payment is confirmed.
            </li>
            <li>Promotions apply only under the announced conditions and dates.</li>
            <li>
              When a paid plan ends without renewal, the account moves to Free. Existing QR codes stay stored, but the Free
              limits apply, including scan history.
            </li>
          </ul>
        ),
      },
      {
        heading: "5. Your content",
        body: (
          <p>
            The content of your QR codes and the files you upload belong to you. You grant us only the permission needed to
            store, display and redirect them while providing the service.
          </p>
        ),
      },
      {
        heading: "6. Availability and liability",
        body: (
          <p>
            We work to keep the service available at all times, but there may be interruptions for maintenance or failures. To
            the extent permitted by law, we are not liable for indirect damages arising from the use or unavailability of the
            service. Static QR codes keep working without ExpressQR; dynamic and file QR codes depend on the service.
          </p>
        ),
      },
      {
        heading: "7. Changes and governing law",
        body: (
          <p>
            We may update these terms and will tell you about meaningful changes. Angolan law applies. Questions: <Mail />.
          </p>
        ),
      },
    ],
  },
};

function useLegalLang(): "pt" | "en" {
  const { valueLang } = useLang();
  return valueLang === "en" ? "en" : "pt";
}

function Privacy() {
  return <LegalPage copy={PRIVACY[useLegalLang()]} />;
}

function Terms() {
  return <LegalPage copy={TERMS[useLegalLang()]} />;
}

export { Privacy, Terms };
