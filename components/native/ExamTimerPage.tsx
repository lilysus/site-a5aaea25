import {copy} from './Copy.tsx';
import {Container} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {uiStringsFor} from '@/lib/ui-strings';
import Countdown from './Countdown.tsx';
import type {NativeRouteProps} from './registry.tsx';
export default function ExamTimerPage({config,content}:NativeRouteProps){
 const s=uiStringsFor('en').tool;
 const closing=content.sections?.find(x=>x.id==='start-exam');
 return <><SiteHeader config={config} currentPath="/exam-timer/"/><main id="main"><Container>
 <h1>{content.h1}</h1>
 <p>{renderCopy(content.heroText)}</p>
 <Countdown s={s} defaultSeconds={1800}/>
 {content.sections?.filter(x=>x.id!=='start-exam').map(section=>(
  <section key={section.id} id={section.id} className="reading">
   <h2>{section.title}</h2>
   {section.body&&<p>{copy(section.body)}</p>}
   {(section.items??[]).map((item,i)=>(
    <div key={i}>{typeof item==='string'?item:<><h3>{item.title}</h3><p>{copy(item.body)}</p></>}</div>
   ))}
  </section>
 ))}
 {content.faq?.map(f=>(
  <details key={f.question}><summary>{f.question}</summary><p>{copy(f.answer)}</p></details>
 ))}
 {closing&&(
  <section id={closing.id} className="ct-closing">
   <h2>{closing.title}</h2>
   <p>{copy(closing.body)}</p>
   {(content.ctas??[]).map(c=><a key={c.label} className={c.primary?'btn-primary':'btn-secondary'} href="#timer">{c.label}</a>)}
  </section>
 )}
 </Container></main><SiteFooter config={config}/></>;
}


function renderCopy(value: string) {
  const text = String(value ?? "");
  const chunks = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return chunks.map((chunk, index) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(chunk);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(chunk);
    if (!link) return chunk;
    const label = link[1];
    const href = link[2];
    if (href.startsWith("https://")) {
      return <a key={index} href={href} data-prose-link="" rel="nofollow noopener" target="_blank">{label}</a>;
    }
    return <a key={index} href={href} data-prose-link="">{label}</a>;
  });
}
