import type { ReactNode } from "react";

const CONTACT = "expressers.ao@gmail.com";
const UPDATED = "13 de Dezembro de 2026";

function LegalPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 pb-24 pt-28 sm:px-8 md:pt-36">
      <header className="space-y-3 border-b border-border pb-8">
        <h1 className="text-[2.25rem] font-semibold leading-[1.1] tracking-[-0.03em]">{title}</h1>
        <p className="text-sm text-muted-foreground">Última actualização: {UPDATED}</p>
        <p className="text-base text-muted-foreground text-pretty">{intro}</p>
      </header>
      <div className="space-y-8 pt-8 text-[0.9375rem] leading-7 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:tracking-tight [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1">
        {children}
      </div>
    </article>
  );
}

function Privacy() {
  return (
    <LegalPage
      title="Política de Privacidade"
      intro="Explicamos que dados o ExpressQR trata, para quê, durante quanto tempo e que direitos tem. O ExpressQR é um serviço da Expressers (expressers.ao), em Luanda, Angola.">
      <section>
        <h2>1. Responsável pelo tratamento</h2>
        <p>
          A Expressers é responsável pelos dados pessoais tratados no ExpressQR, nos termos da Lei n.º 22/11, de 17 de
          Junho (Lei da Protecção de Dados Pessoais). Contacto: <a className="underline" href={`mailto:${CONTACT}`}>{CONTACT}</a>.
        </p>
      </section>
      <section>
        <h2>2. Que dados tratamos</h2>
        <ul>
          <li>Conta: nome, email, telefone (opcional), foto de perfil (opcional) e senha guardada só em forma cifrada (hash).</li>
          <li>Login com Google: nome, email e identificador da conta Google. Não recebemos a sua senha do Google.</li>
          <li>Conteúdo dos QR codes que cria (links, textos, dados de Wi-Fi, contactos, eventos) e o design escolhido.</li>
          <li>
            Leituras dos QR dinâmicos: data e hora, tipo de dispositivo e navegador, origem, e uma localização aproximada
            (país, região e cidade) obtida a partir do endereço IP. O endereço IP é truncado antes de ser guardado (IPv4 /24,
            IPv6 /48): nunca guardamos o endereço completo de quem lê.
          </li>
          <li>Registos técnicos e de segurança (por exemplo, tentativas de login), para proteger o serviço.</li>
        </ul>
        <p>O gerador sem conta da página inicial não guarda o conteúdo dos QR codes no servidor.</p>
      </section>
      <section>
        <h2>3. Para que usamos os dados</h2>
        <ul>
          <li>Prestar o serviço: criar, guardar, redireccionar e mostrar estatísticas dos seus QR codes.</li>
          <li>Gerir a conta e o plano, e enviar emails de serviço (confirmação, recuperação de senha, avisos de plano e de segurança).</li>
          <li>Prevenir abusos, fraude e utilizações ilícitas, e cumprir obrigações legais.</li>
        </ul>
        <p>Não vendemos dados pessoais nem os usamos para publicidade.</p>
      </section>
      <section>
        <h2>4. Durante quanto tempo</h2>
        <ul>
          <li>Dados da conta e QR codes: enquanto a conta existir. Ao eliminar a conta, são apagados de imediato.</li>
          <li>Leituras: 7 dias no plano Free, 30 dias no Pro e 60 dias no Premium. Depois disso são apagadas automaticamente.</li>
          <li>Registos de segurança e notificações: por um período limitado, apenas o necessário para proteger o serviço.</li>
        </ul>
      </section>
      <section>
        <h2>5. Com quem partilhamos</h2>
        <p>Usamos fornecedores que tratam dados apenas em nosso nome e para prestar o serviço:</p>
        <ul>
          <li>Alojamento da aplicação e da base de dados em servidor virtual dedicado (VPS).</li>
          <li>Vercel (entrega do site e redireccionamento dos QR codes).</li>
          <li>Resend (envio de emails de serviço).</li>
          <li>Google (apenas se usar o login com Google).</li>
          <li>Cloudflare (DNS).</li>
        </ul>
        <p>Alguns destes fornecedores podem tratar dados fora de Angola, com as garantias adequadas.</p>
      </section>
      <section>
        <h2>6. Os seus direitos</h2>
        <p>
          Pode aceder, rectificar e eliminar os seus dados, e opor-se ao tratamento. Grande parte faz-se na própria
          conta (perfil, mudança de email, eliminação da conta). Para o resto, escreva para{" "}
          <a className="underline" href={`mailto:${CONTACT}`}>{CONTACT}</a>. Pode também apresentar queixa à Agência
          de Protecção de Dados (APD).
        </p>
      </section>
      <section>
        <h2>7. Segurança</h2>
        <p>
          Ligações cifradas (HTTPS), senhas guardadas com hash, sessões que podem ser terminadas, limites contra
          tentativas repetidas e cópias de segurança da base de dados. Nenhum sistema é infalível: se detectarmos uma
          violação que o afecte, avisamos.
        </p>
      </section>
      <section>
        <h2>8. Alterações</h2>
        <p>Se esta política mudar de forma relevante, avisamos por email ou no próprio serviço.</p>
      </section>
    </LegalPage>
  );
}

function Terms() {
  return (
    <LegalPage
      title="Termos de Utilização"
      intro="Estas são as regras de utilização do ExpressQR, um serviço da Expressers (expressers.ao). Ao usar o serviço, aceita estes termos.">
      <section>
        <h2>1. O serviço</h2>
        <p>
          O ExpressQR permite criar QR codes estáticos e dinâmicos, personalizar o seu design, organizá-los e ver
          estatísticas de leitura, de acordo com o plano activo (Free, Pro ou Premium).
        </p>
      </section>
      <section>
        <h2>2. Conta</h2>
        <ul>
          <li>Deve dar dados verdadeiros e manter a senha em segurança. É responsável pelo que for feito com a sua conta.</li>
          <li>Pode eliminar a conta a qualquer momento nas definições.</li>
        </ul>
      </section>
      <section>
        <h2>3. Utilização aceitável</h2>
        <p>Não pode usar o ExpressQR para:</p>
        <ul>
          <li>phishing, burlas, malware ou qualquer conteúdo que engane quem lê o QR;</li>
          <li>conteúdo ilegal, que viole direitos de terceiros ou que incite ao ódio ou à violência;</li>
          <li>spam, ou para contornar limites técnicos e de plano do serviço.</li>
        </ul>
        <p>Podemos desactivar QR codes ou suspender contas que violem estas regras, quando possível com aviso prévio.</p>
      </section>
      <section>
        <h2>4. Planos e pagamentos</h2>
        <ul>
          <li>O plano Free é gratuito, com os limites indicados na página de planos.</li>
          <li>
            Os planos Pro e Premium são pagos em kwanzas, por período mensal ou anual, e activados pela nossa equipa
            depois da confirmação do pagamento.
          </li>
          <li>
            Quando um plano pago termina sem renovação, a conta passa para o Free. Os QR codes existentes continuam
            guardados, mas aplicam-se os limites do Free, incluindo o histórico de leituras.
          </li>
        </ul>
      </section>
      <section>
        <h2>5. Os seus conteúdos</h2>
        <p>
          O conteúdo dos seus QR codes é seu. Concede-nos apenas a autorização necessária para o guardar, mostrar e
          redireccionar enquanto presta o serviço.
        </p>
      </section>
      <section>
        <h2>6. Disponibilidade e responsabilidade</h2>
        <p>
          Trabalhamos para manter o serviço sempre disponível, mas podem existir interrupções por manutenção ou falhas.
          Na medida permitida por lei, não respondemos por danos indirectos resultantes do uso ou da indisponibilidade
          do serviço. Os QR codes estáticos continuam a funcionar sem o ExpressQR; os dinâmicos dependem do serviço.
        </p>
      </section>
      <section>
        <h2>7. Alterações e lei aplicável</h2>
        <p>
          Podemos actualizar estes termos e avisaremos de mudanças relevantes. Aplica-se a lei angolana. Dúvidas:{" "}
          <a className="underline" href={`mailto:${CONTACT}`}>{CONTACT}</a>.
        </p>
      </section>
    </LegalPage>
  );
}

export { Privacy, Terms };
