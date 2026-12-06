import {copy} from './Copy';
import {Container} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {uiStringsFor} from '@/lib/ui-strings';
import Countdown from './Countdown';
import type {NativeRouteProps} from './registry';
export default function HomePage({config,content}:NativeRouteProps){return <><SiteHeader config={config} currentPath="/"/><main id="main"><Container><h1>{content.h1}</h1><p>{content.heroText?.split('. ')[0]}.</p><Countdown s={uiStringsFor('en').tool}/>{content.sections?.filter(section=>section.id!=='start-now').map(section=><section key={section.id} id={section.id} className="reading"><h2>{section.title}</h2><p>{copy(section.body)}</p>{(section.items??section.steps)?.map((item,i)=><div key={i}>{typeof item==='string'?item:<><h3>{item.title}</h3><p>{copy(item.body)}</p></>}</div>)}</section>)}{content.faq?.map(f=><details key={f.question}><summary>{f.question}</summary><p>{copy(f.answer)}</p></details>)}{content.sections?.filter(section=>section.id==='start-now').map(section=><section key={section.id} id={section.id} className="ct-closing"><h2>{section.title}</h2><p>{copy(section.body)}</p><a className="btn-primary" href="#timer">{uiStringsFor('en').tool.startLabel}</a></section>)}</Container></main><SiteFooter config={config}/></>}
