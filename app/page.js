'use client'
import {useEffect,useMemo,useState} from 'react'
import {createClient} from '../lib/supabase-browser'

const fallback=[
['Baleron Wiejski Extra','Country-Style Baleron Extra'],
['Boczek Wiejski Extra','Country-Style Pork Belly Extra'],
['Kabanosy Wiejskie Extra','Country-Style Kabanos Extra'],
['Kaszanka Wiejska Extra','Country-Style Blood Sausage Extra'],
['Kiełbasa Szynkowa Extra','Ham Sausage Extra'],
['Kiełbasa Wiejska z Galaretką Extra','Country-Style Sausage with Aspic Extra'],
['Kiełbasa Zwyczajna Extra','Traditional Sausage Extra'],
['Kiełbasa Żywiecka Extra','Żywiecka Sausage Extra'],
['Kiszka Wiejska Extra','Country-Style Kiszka Extra'],
['Rolada Boczkowa Extra','Pork Belly Roulade Extra'],
['Salceson Wiejski Extra','Country-Style Head Cheese Extra'],
['Schab z Wędzarni Extra','Smoked Pork Loin Extra'],
['Szynka Dymiona Extra','Smoked Ham Extra'],
['Szynka od Bacy Extra','Highlander-Style Ham Extra'],
['Szynka od Juhasa Extra','Shepherd-Style Ham Extra'],
['Szynka Ogniem Wędzona Extra','Fire-Smoked Ham Extra'],
['Szynka Polska Extra','Polish Ham Extra'],
['Szynka z Wędzarni Extra','Smoked Ham from the Smokehouse Extra'],
['Żeberka Wiejskie Extra','Country-Style Smoked Ribs Extra'],
['Baleron Wiejski','Country-Style Baleron'],
['Bekon Wiejski','Country-Style Bacon'],
['Boczek Wiejski','Country-Style Pork Belly'],
['Kabanos Pieczony Wiejski','Country-Style Roasted Kabanos'],
['Kiełbasa Krakowska Wiejska','Country-Style Krakowska Sausage'],
['Kiełbasa na Szynce Wiejska','Country-Style Ham Sausage'],
['Kiełbasa Schabowa Wiejska','Country-Style Pork Loin Sausage'],
['Kiełbasa Szlachecka Wiejska','Country-Style Noble Sausage'],
['Kiełbasa Szynkowa Wiejska','Country-Style Ham Sausage'],
['Kiełbasa Wiejska','Country-Style Sausage'],
['Kiełbasa Wieprzowo Cielęca Wiejska','Country-Style Pork & Veal Sausage'],
['Polędwiczka Pieczona Wiejska','Country-Style Roasted Pork Tenderloin'],
['Polędwiczka w Ziołach Wiejska','Country-Style Herb Pork Tenderloin'],
['Rolada Boczkowa Wiejska','Country-Style Pork Belly Roulade'],
['Schab Pieczony Wiejski','Country-Style Roasted Pork Loin'],
['Schab Tradycyjny Wiejski','Traditional Country-Style Pork Loin'],
['Schab w Siatce Wiejski','Country-Style Pork Loin in Netting'],
['Szynka Chłopska Wiejska','Country-Style Peasant Ham'],
['Szynka Pieczona na Ogniu Wiejska','Country-Style Fire-Roasted Ham'],
['Szynka Szlachecka Wiejska','Country-Style Noble Ham'],
['Szynka Tradycyjna Wiejska','Traditional Country-Style Ham'],
['Szynka w Siatce Wiejska','Country-Style Ham in Netting'],
['Wędzonka Wiejska','Country-Style Smoked Pork'],
['Baleron Swojski','Homestyle Baleron'],
['Kiełbasa Sucha Czosnkowa Swojska','Homestyle Dry Garlic Sausage'],
['Boczek Jacka Swojski','Jacek’s Homestyle Pork Belly'],
['Rolada Schabowa Swojska','Homestyle Pork Loin Roulade'],
['Kiełbasa Podsuszano Swojska','Homestyle Semi-Dry Sausage'],
['Szynka Płaska Swojska','Homestyle Flat Ham'],
['Schab Swojski','Homestyle Pork Loin'],
['Szynka Swojska','Homestyle Ham'],
['Szynkowa Gruba Swojska','Homestyle Thick Ham Sausage']
]

function imgFor(id){
  return `/images/${String(id).padStart(2,'0')}.jpg`
}

function getDeliverySchedule(){
  const now=new Date()
  const holidayCutoff=new Date(2027,0,3,15,0,0)
  let cutoff

  // Holiday pause: collect the next orders only until Sunday 3 January 2027, 15:00.
  if(now<=holidayCutoff){
    cutoff=new Date(2027,0,3)
  }else{
    const day=now.getDay()
    const afterCutoff=day===0 && (
      now.getHours()>15 ||
      (now.getHours()===15 && now.getMinutes()>0) ||
      (now.getHours()===15 && now.getMinutes()===0 && now.getSeconds()>0)
    )

    let daysToCutoff=(7-day)%7
    if(day===0 && afterCutoff) daysToCutoff=7

    cutoff=new Date(now)
    cutoff.setHours(0,0,0,0)
    cutoff.setDate(cutoff.getDate()+daysToCutoff)
  }

  const deliveryStart=new Date(cutoff)
  deliveryStart.setDate(deliveryStart.getDate()+(cutoff.getTime()===new Date(2027,0,3).getTime()?8:9))

  const deliveryEnd=new Date(deliveryStart)
  deliveryEnd.setDate(deliveryEnd.getDate()+(cutoff.getTime()===new Date(2027,0,3).getTime()?2:3))

  const formatDate=(date,language)=>{
    return new Intl.DateTimeFormat(language==='pl'?'pl-PL':'en-GB',{
      day:'2-digit',
      month:'2-digit',
      year:'numeric'
    }).format(date)
  }

  return {
    cutoff,
    deliveryStart,
    deliveryEnd,
    cutoffText:formatDate(cutoff,'pl'),
    cutoffTextEn:formatDate(cutoff,'en'),
    deliveryStartText:formatDate(deliveryStart,'pl'),
    deliveryStartTextEn:formatDate(deliveryStart,'en'),
    deliveryEndText:formatDate(deliveryEnd,'pl'),
    deliveryEndTextEn:formatDate(deliveryEnd,'en')
  }
}

export default function Home(){
  const supabase=useMemo(()=>createClient(),[])
  const [products,setProducts]=useState([])
  const [q,setQ]=useState('')
  const [category,setCategory]=useState('ALL')
  const [lang,setLang]=useState(()=>typeof window!=='undefined'?(localStorage.getItem('pt-lang')||'pl'):'pl')
  const [cart,setCart]=useState([])
  const [user,setUser]=useState(null)
  const [loading,setLoading]=useState(true)
  const [promoPopupOpen,setPromoPopupOpen]=useState(false)
  const [selectedProduct,setSelectedProduct]=useState(null)
useEffect(()=>{
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('/sw.js')
      .catch(()=>{})
  }
},[])
  useEffect(()=>{
    (async()=>{
      const {data:{user}}=await supabase.auth.getUser()
      setUser(user)

      const {data}=await supabase
        .from('products')
        .select('*')
        .eq('active',true)
        .order('sort_order')

      if(data?.length){
        setProducts(data)
      }else{
        setProducts(
          fallback.map((x,i)=>({
            id:i+1,
            name_pl:x[0],
            name_en:x[1],
            price:null,
            currency:'GBP',
            unit:'kg',
            active:true
          }))
        )
      }

      setLoading(false)
    })()
  },[supabase])

  const popupProduct = products.find(p =>
    /schab.*boczku|boczku.*schab/i.test(p.name_pl || '') && p.image_url
  )

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.user) {
        setUser(session.user)
        const shownKey = `pt-schab-popup-shown-${session.user.id}`
        if (event === 'SIGNED_IN' || !sessionStorage.getItem(shownKey)) {
          sessionStorage.setItem(shownKey, '1')
          setPromoPopupOpen(true)
        }
      } else if (event === 'SIGNED_OUT') {
        for (let i = sessionStorage.length - 1; i >= 0; i--) {
          const key = sessionStorage.key(i)
          if (key?.startsWith('pt-schab-popup-shown-')) sessionStorage.removeItem(key)
        }
        setUser(null)
        setPromoPopupOpen(false)
      }
    })
    return () => subscription.unsubscribe()
  }, [supabase])

  const closePromoPopup = () => {
    setPromoPopupOpen(false)
  }

  const openPopupProduct = () => {
    const name = popupProduct?.name_pl || 'Schab na boczku'
    closePromoPopup()
    setCategory('ALL')
    setQ(name)
    setTimeout(() => {
      const product = products.find(p => p.id === popupProduct?.id)
      const element = product ? document.getElementById(`product-${product.id}`) : null
      element?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 250)
  }


  useEffect(()=>{
    const raw=localStorage.getItem('pt-cart')
    if(raw){
      try{
        setCart(JSON.parse(raw))
      }catch{}
    }
  },[])

  useEffect(()=>{
    localStorage.setItem('pt-cart',JSON.stringify(cart))
  },[cart])

 const today=new Date().toISOString().slice(0,10)

const filtered=products.filter(p=>
  (category==='ALL' || p.category===category) &&
  (p.name_pl+' '+p.name_en).toLowerCase().includes(q.toLowerCase())
)

const getProductGroup = (p) => {
  const name = (p.name_pl || '').trim().toUpperCase()
  const categoryName = (p.category || '').trim().toUpperCase()

  // Eggs and oscypek cheese always appear after the meat products.
  if (categoryName.includes('JAJ') || categoryName.includes('EGG') || /JAJ|EGG/.test(name)) return 100
  if (categoryName.includes('OSCYP') || categoryName.includes('OSCYPEK') || /OSCYP|OSCYPEK/.test(name)) return 101

  if (name.startsWith('KR ')) return 3
  if (name.startsWith('M ')) return 1
  if (name.startsWith('K ')) return 2
  if (name.startsWith('P ')) return 4
  if (name.startsWith('B ')) return 5

  return 99
}

// Tymczasowy priorytet dla produktów M.A – aktywny do 4 grudnia 2026 włącznie.
const maPriorityActive = today <= '2026-12-04'

const ordered=[...filtered].sort((a,b)=>{
  const aIsMA = maPriorityActive &&
    (a.name_pl || '').trim().toUpperCase().startsWith('M.A')
  const bIsMA = maPriorityActive &&
    (b.name_pl || '').trim().toUpperCase().startsWith('M.A')

  // Przez dwa tygodnie produkty M.A są na samej górze oferty.
  if (aIsMA !== bIsMA) {
    return Number(bIsMA) - Number(aIsMA)
  }

  const groupA = getProductGroup(a)
  const groupB = getProductGroup(b)

  // Eggs and oscypek cheese stay at the very end, even when on promotion.
  if ((groupA >= 100 || groupB >= 100) && groupA !== groupB) {
    return groupA - groupB
  }

  const ap=a.is_promotion &&
    (!a.promotion_from || a.promotion_from<=today) &&
    (!a.promotion_to || a.promotion_to>=today)

  const bp=b.is_promotion &&
    (!b.promotion_from || b.promotion_from<=today) &&
    (!b.promotion_to || b.promotion_to>=today)

  // Pozostałe promocje zachowują dotychczasowy priorytet.
  if (Number(bp) !== Number(ap)) {
    return Number(bp)-Number(ap)
  }

  // Pozostałe produkty grupujemy po skrócie.
  if (groupA !== groupB) {
    return groupA - groupB
  }

  // W obrębie grupy zachowujemy obecne sort_order.
  return Number(a.sort_order || 0) - Number(b.sort_order || 0)
})

const promotionCount=ordered.filter(p=>
  p.is_promotion &&
  (!p.promotion_from || p.promotion_from<=today) &&
  (!p.promotion_to || p.promotion_to>=today)
).length
const prlProduct=products.find(p=>(p.name_pl||'').trim().toUpperCase().startsWith('PRL'))
const maProduct=products.find(p=>(p.name_pl||'').trim().toUpperCase().startsWith('M.A'))
const activePromotions=products.filter(p=>
  p.is_promotion &&
  (!p.promotion_from || p.promotion_from<=today) &&
  (!p.promotion_to || p.promotion_to>=today)
).slice(0,6)
 const goToProduct = (id) => {
    setCategory('ALL')
    setQ('')

    setTimeout(() => {
      const element = document.getElementById(`product-${id}`)
      if (element) {
        element.scrollIntoView({ behavior:'smooth', block:'center' })
        element.style.outline='4px solid #d71920'
        element.style.outlineOffset='6px'
        element.style.transition='outline 0.2s ease'
        setTimeout(() => {
          element.style.outline=''
          element.style.outlineOffset=''
        }, 2200)
      }
    }, 80)
  }

 const add=(p,qty,unit)=>{
  qty=Math.max(1,Math.round(Number(qty)||1))

  const today=new Date().toISOString().slice(0,10)

  const promotionActive =
    p.is_promotion &&
    (!p.promotion_from || p.promotion_from<=today) &&
    (!p.promotion_to || p.promotion_to>=today) &&
    p.promotion_price != null

  const cartPrice = promotionActive
    ? Number(p.promotion_price)
    : Number(p.price)||0

  setCart(c=>{
    const i=c.findIndex(x=>x.id===p.id&&x.unit===unit)

    if(i>=0){
      const n=[...c]
      n[i]={
        ...n[i],
        qty:n[i].qty+qty,
        price:cartPrice
      }
      return n
    }

    return [
      ...c,
      {
        ...p,
        qty,
        unit,
        price:cartPrice
      }
    ]
  })
}

  const count=cart.reduce((s,x)=>s+x.qty,0)
  const total=cart.reduce((s,x)=>s+(Number(x.price)||0)*x.qty,0)

  return <>
    <Snowfall/>
    <ChristmasLights/>
    <header>
      <div className="top">
        <a href="/" className="brand">
          <img src="/images/logo.png" alt="Polska Tradycja"/>
        </a>

        <nav>
<button onClick={()=>{
  const newLang=lang==='pl'?'en':'pl';
  setLang(newLang);
  localStorage.setItem('pt-lang',newLang);
}}>
  PL / EN
</button>

          {user ? <>
          <a className="btn" href="/konto">{lang==='pl'?'Konto':'Account'}</a>
         <a className="btn" href="/zamowienia">{lang==='pl'?'Zamówienia':'Orders'}</a>

            {user.email&&
              <button onClick={async()=>{
                await supabase.auth.signOut()
                location.reload()
              }}>
         {lang==='pl'?'Wyloguj':'Log out'}
              </button>
            }
          </> : <>
            <a className="btn" href="/login">{lang==='pl'?'Zaloguj':'Log in'}</a>
            <a className="primary btn" href="/rejestracja">{lang==='pl'?'Rejestracja':'Register'}</a>
          </>}

        <a className="btn" href="#kontakt">
  {lang==='pl'?'Kontakt':'Contact'}
</a>

        <a className="primary btn" href="/zamowienia#koszyk">
  {lang==='pl'?'Koszyk':'Cart'} ({Math.round(count*100)/100})
</a>
        
        </nav>
      </div>
    </header>

    <main>
      <section className="hero">
        <div>
          <span className="eyebrow">POLSKA TRADYCJA</span>

          <h1>
            {lang==='pl'?'Oferta & Zamówienia':'Products & Orders'}
          </h1>

          <p>
            {lang==='pl'
              ?'Wybierz produkty, ilość i dodaj do koszyka.'
              :'Choose products, quantity and add to cart.'}
          </p>

          {(() => {
            const schedule=getDeliverySchedule()
            return (
              <div style={{
                marginTop:'18px',
                padding:'14px 18px',
                border:'3px solid #d71920',
                borderRadius:'14px',
                background:'#083b20',
                color:'#fff',
                boxShadow:'0 5px 14px rgba(107,63,42,0.25)',
                fontWeight:'700',
                fontSize:'15px',
                lineHeight:'1.6',
                textAlign:'center'
              }}>
                🚚 {lang==='pl'
                  ? <>Najbliższa dostawa: <b>{schedule.deliveryStartText} – {schedule.deliveryEndText}</b><br/>📅 Zamów do: <b>niedzieli {schedule.cutoffText}, godz. 15:00</b></>
                  : <>Next delivery: <b>{schedule.deliveryStartTextEn} – {schedule.deliveryEndTextEn}</b><br/>📅 Order by: <b>Sunday {schedule.cutoffTextEn}, 3:00 PM</b></>}
              </div>
            )
          })()}
        </div>
      </section>

      <section className="christmas-banner" aria-label={lang==='pl'?'Życzenia świąteczne i noworoczne':'Christmas and New Year wishes'}>
        <div style={{
          margin:'12px 0 18px',
          padding:'22px 24px',
          border:'2px solid #d8ad55',
          borderRadius:'16px',
          background:'linear-gradient(120deg,#0d482b 0%,#176b3a 52%,#0d482b 100%)',
          color:'#fffaf0',
          boxShadow:'0 6px 20px rgba(20,65,38,.22)',
          textAlign:'center',
          lineHeight:'1.55'
        }}>
          <div className="christmas-wish-title" style={{fontSize:'clamp(23px,3vw,32px)',fontWeight:'900',letterSpacing:'.3px',marginBottom:'9px'}}>
            {lang==='pl'
              ? <><span>🎄 WESOŁYCH ŚWIĄT I</span><span>SZCZĘŚLIWEGO NOWEGO ROKU! ✨</span></>
              : <><span>🎄 MERRY CHRISTMAS &</span><span>A HAPPY NEW YEAR! ✨</span></>}
          </div>
          <div style={{fontSize:'clamp(15px,1.8vw,19px)',fontWeight:'600',maxWidth:'950px',margin:'0 auto'}}>
            {lang==='pl'
              ? 'Niech Święta Bożego Narodzenia przyniosą Państwu spokój, radość i rodzinne ciepło, a Nowy Rok 2027 obfituje w zdrowie, szczęście i spełnienie marzeń.'
              : 'May Christmas bring you peace, joy and the warmth of family, and may the New Year 2027 be filled with health, happiness and dreams come true.'}
          </div>
          <div style={{fontSize:'clamp(14px,1.6vw,17px)',fontWeight:'900',color:'#ffe2a0',marginTop:'12px',letterSpacing:'.5px'}}>
            {lang==='pl'?'Serdeczne życzenia – zespół POLSKA TRADYCJA':'Warmest wishes – the POLSKA TRADYCJA team'}
          </div>
        </div>
      </section>


{maProduct && (
  <section style={{margin:'22px 0 18px'}}>
    <style>{`
      @keyframes maBannerGlow {
        0%,100% { box-shadow: 0 8px 22px rgba(90,20,12,.22), inset 0 0 0 1px rgba(255,255,255,.25); }
        50% { box-shadow: 0 10px 30px rgba(255,190,40,.42), inset 0 0 0 1px rgba(255,255,255,.55); }
      }
      @keyframes maBannerShine {
        0% { transform: translateX(-150%) skewX(-18deg); }
        65%,100% { transform: translateX(260%) skewX(-18deg); }
      }
      .ma-new-banner { animation: maBannerGlow 3.2s ease-in-out infinite; }
      .ma-new-banner:focus-visible { outline: 4px solid #173f2a; outline-offset: 4px; }
      .ma-new-banner:hover { transform: translateY(-2px) scale(1.005); filter: saturate(1.12); }
      @media (prefers-reduced-motion: reduce) {
        .ma-new-banner { animation: none; }
        .ma-new-banner .ma-shine { display:none; }
      }
    `}</style>
    <button
      type="button"
      className="ma-new-banner"
      onClick={()=>{
        setCategory('ALL')
        setQ('M.A')
        setTimeout(()=>{
          const element=document.getElementById(`product-${maProduct.id}`)
          if(element){
            element.scrollIntoView({behavior:'smooth',block:'center'})
            element.style.outline='4px solid #d71920'
            element.style.outlineOffset='6px'
            element.style.transition='outline 0.2s ease'
            setTimeout(()=>{
              element.style.outline=''
              element.style.outlineOffset=''
            },2200)
          }
        },100)
      }}
      aria-label={lang==='pl'?'Zobacz wszystkie wędliny Mistrza Andrzeja':'Discover all Master Andrzej’s cured meats'}
      style={{
        position:'relative',
        display:'block',
        width:'100%',
        overflow:'hidden',
        border:'3px solid #f5d36b',
        borderRadius:'18px',
        padding:'clamp(18px,3vw,30px) 18px',
        cursor:'pointer',
        color:'#fff8df',
        textAlign:'center',
        background:'linear-gradient(115deg,#7b1717 0%,#c52b20 38%,#e77b20 72%,#8c1d18 100%)',
        transition:'transform .2s ease, filter .2s ease',
        animation:'maBannerGlow 3.2s ease-in-out infinite'
      }}
    >
      <span className="ma-shine" aria-hidden="true" style={{
        position:'absolute',
        top:'-30%',
        left:0,
        width:'22%',
        height:'160%',
        background:'linear-gradient(90deg,transparent,rgba(255,255,255,.28),transparent)',
        animation:'maBannerShine 5s ease-in-out infinite',
        pointerEvents:'none'
      }}/>
      <span style={{
        display:'inline-block',
        marginBottom:'9px',
        padding:'5px 13px',
        borderRadius:'999px',
        background:'#f8d66d',
        color:'#651b14',
        fontSize:'13px',
        fontWeight:'1000',
        letterSpacing:'2px',
        boxShadow:'0 2px 0 rgba(70,20,10,.25)'
      }}>{lang==='pl'?'✦ WYJĄTKOWA SERIA ✦':'✦ SPECIAL SELECTION ✦'}</span>
      <span style={{
        display:'block',
        fontSize:'clamp(25px,5vw,42px)',
        lineHeight:1.12,
        fontWeight:'1000',
        letterSpacing:'1.5px',
        textShadow:'0 3px 0 rgba(70,12,8,.35), 0 5px 14px rgba(0,0,0,.2)'
      }}>{lang==='pl'?'WĘDLINY MISTRZA ANDRZEJA':'MASTER ANDRZEJ’S CURED MEATS'}</span>
      <span style={{
        display:'block',
        marginTop:'8px',
        fontSize:'clamp(15px,2.5vw,19px)',
        fontWeight:'800',
        color:'#fff1c4'
      }}>{lang==='pl'?'Poznaj wyjątkowe produkty z serii M.A':'Discover the special M.A product range'}</span>
      <span style={{
        display:'inline-block',
        marginTop:'15px',
        padding:'10px 20px',
        borderRadius:'10px',
        background:'#f8d66d',
        color:'#651b14',
        fontSize:'15px',
        fontWeight:'1000',
        letterSpacing:'.5px',
        boxShadow:'0 4px 0 #8b4b17'
      }}>{lang==='pl'?'ZOBACZ PRODUKTY  →':'EXPLORE PRODUCTS  →'}</span>
    </button>
  </section>
)}

{prlProduct && (
  <section style={{margin:'22px 0 18px'}}>
    <style>{`
      @keyframes prlBannerGlow {
        0%,100% { box-shadow: 0 8px 22px rgba(90,20,12,.22), inset 0 0 0 1px rgba(255,255,255,.25); }
        50% { box-shadow: 0 10px 30px rgba(255,190,40,.42), inset 0 0 0 1px rgba(255,255,255,.55); }
      }
      @keyframes prlBannerShine {
        0% { transform: translateX(-150%) skewX(-18deg); }
        65%,100% { transform: translateX(260%) skewX(-18deg); }
      }
      .prl-new-banner { animation: prlBannerGlow 3.2s ease-in-out infinite; }
      .prl-new-banner:focus-visible { outline: 4px solid #173f2a; outline-offset: 4px; }
      .prl-new-banner:hover { transform: translateY(-2px) scale(1.005); filter: saturate(1.12); }
      @media (prefers-reduced-motion: reduce) {
        .prl-new-banner { animation: none; }
        .prl-new-banner .prl-shine { display:none; }
      }
    `}</style>
    <button
      type="button"
      className="prl-new-banner"
      onClick={()=>{
        setCategory('ALL')
        setQ('PRL')
        setTimeout(()=>{
          const element=document.getElementById(`product-${prlProduct.id}`)
          if(element){
            element.scrollIntoView({behavior:'smooth',block:'center'})
            element.style.outline='4px solid #d71920'
            element.style.outlineOffset='6px'
            element.style.transition='outline 0.2s ease'
            setTimeout(()=>{
              element.style.outline=''
              element.style.outlineOffset=''
            },2200)
          }
        },100)
      }}
      aria-label={lang==='pl'?'Zobacz nowości – produkty PRL':'Discover new products – PRL range'}
      style={{
        position:'relative',
        display:'block',
        width:'100%',
        overflow:'hidden',
        border:'3px solid #f5d36b',
        borderRadius:'18px',
        padding:'clamp(18px,3vw,30px) 18px',
        cursor:'pointer',
        color:'#fff8df',
        textAlign:'center',
        background:'linear-gradient(115deg,#7b1717 0%,#c52b20 38%,#e77b20 72%,#8c1d18 100%)',
        transition:'transform .2s ease, filter .2s ease',
        animation:'prlBannerGlow 3.2s ease-in-out infinite'
      }}
    >
      <span className="prl-shine" aria-hidden="true" style={{
        position:'absolute',
        top:'-30%',
        left:0,
        width:'22%',
        height:'160%',
        background:'linear-gradient(90deg,transparent,rgba(255,255,255,.28),transparent)',
        animation:'prlBannerShine 5s ease-in-out infinite',
        pointerEvents:'none'
      }}/>
      <span style={{
        display:'inline-block',
        marginBottom:'9px',
        padding:'5px 13px',
        borderRadius:'999px',
        background:'#f8d66d',
        color:'#651b14',
        fontSize:'13px',
        fontWeight:'1000',
        letterSpacing:'2px',
        boxShadow:'0 2px 0 rgba(70,20,10,.25)'
      }}>{lang==='pl'?'✦ NOWOŚCI ✦':'✦ NEW ARRIVALS ✦'}</span>
      <span style={{
        display:'block',
        fontSize:'clamp(25px,5vw,42px)',
        lineHeight:1.12,
        fontWeight:'1000',
        letterSpacing:'1.5px',
        textShadow:'0 3px 0 rgba(70,12,8,.35), 0 5px 14px rgba(0,0,0,.2)'
      }}>{lang==='pl'?'POWRÓT SMAKÓW PRL':'A TASTE OF THE PRL ERA'}</span>
      <span style={{
        display:'block',
        marginTop:'8px',
        fontSize:'clamp(15px,2.5vw,19px)',
        fontWeight:'800',
        color:'#fff1c4'
      }}>{lang==='pl'?'Poznaj nasze produkty z serii PRL':'Discover our PRL product range'}</span>
      <span style={{
        display:'inline-block',
        marginTop:'15px',
        padding:'10px 20px',
        borderRadius:'10px',
        background:'#f8d66d',
        color:'#651b14',
        fontSize:'15px',
        fontWeight:'1000',
        letterSpacing:'.5px',
        boxShadow:'0 4px 0 #8b4b17'
      }}>{lang==='pl'?'ZOBACZ PRODUKTY  →':'EXPLORE PRODUCTS  →'}</span>
    </button>
  </section>
)}

{activePromotions.length > 0 && (
 <section style={{
  margin:'18px 0',
  padding:'14px',
  border:'2px solid #d71920',
  borderRadius:'16px',
  background:'#fff7f7',
  position:'relative',
  overflow:'visible'
}}>
  <div className="promo-percent-bg" aria-hidden="true">
  %　　%　　　%　　　%　　　%　　　%　　　%　　　%　　　%
　　%　　　%　　　%　　　%　　　%　　　%　　　%　　　%
%　　　%　　　%　　　%　　　%　　　%　　　%　　　%　　　%
　　%　　　%　　　%　　　%　　　%　　　%　　　%　　　%
</div>
    <div className="promo-title-wrap" aria-label={lang==='pl'?'Promocje':'Special offers'}>
  <div className="promo-title-track">
    <span>{lang==='pl'?'✦ PROMOCJE  •  WYJĄTKOWE CENY  •  SPRAWDŹ OKAZJE  •  ':'✦ SPECIAL OFFERS  •  GREAT PRICES  •  SHOP THE DEALS  •  '}</span>
    <span aria-hidden="true">{lang==='pl'?'✦ PROMOCJE  •  WYJĄTKOWE CENY  •  SPRAWDŹ OKAZJE  •  ':'✦ SPECIAL OFFERS  •  GREAT PRICES  •  SHOP THE DEALS  •  '}</span>
    <span aria-hidden="true">{lang==='pl'?'✦ PROMOCJE  •  WYJĄTKOWE CENY  •  SPRAWDŹ OKAZJE  •  ':'✦ SPECIAL OFFERS  •  GREAT PRICES  •  SHOP THE DEALS  •  '}</span>
    <span aria-hidden="true">{lang==='pl'?'✦ PROMOCJE  •  WYJĄTKOWE CENY  •  SPRAWDŹ OKAZJE  •  ':'✦ SPECIAL OFFERS  •  GREAT PRICES  •  SHOP THE DEALS  •  '}</span>
    <span aria-hidden="true">{lang==='pl'?'✦ PROMOCJE  •  WYJĄTKOWE CENY  •  SPRAWDŹ OKAZJE  •  ':'✦ SPECIAL OFFERS  •  GREAT PRICES  •  SHOP THE DEALS  •  '}</span>
    <span aria-hidden="true">{lang==='pl'?'✦ PROMOCJE  •  WYJĄTKOWE CENY  •  SPRAWDŹ OKAZJE  •  ':'✦ SPECIAL OFFERS  •  GREAT PRICES  •  SHOP THE DEALS  •  '}</span>
  </div>
</div>

    <style>{`
      .promo-card:hover .promo-image{
        transform:scale(2.8);
        z-index:50;
        box-shadow:0 10px 25px rgba(0,0,0,.25);
      }
      .promo-card:hover{
        z-index:40;
      }
    `}</style>
    <div style={{
      display:'grid',
     gridTemplateColumns:'repeat(auto-fit,minmax(240px,320px))',
justifyContent:'center',
      gap:'10px'
    }}>
      {activePromotions.map(p => (
        <button
          key={p.id}
          type="button"
          className="promo-card"
          onClick={()=>goToProduct(p.id)}
          style={{
            display:'flex',
            alignItems:'center',
            gap:'10px',
            padding:'10px',
            background:'#fff',
            borderRadius:'12px',
            border:'1px solid #f0caca',
            cursor:'pointer',
            textAlign:'left',
            width:'100%',
            position:'relative',
            overflow:'visible'
          }}
        >
          <img
            className="promo-image"
            src={p.image_url || imgFor(p.id)}
            alt={p.name_pl}
            style={{
              width:'58px',
              height:'58px',
              objectFit:'cover',
              borderRadius:'9px',
              position:'relative',
              zIndex:1,
              transition:'transform .2s ease, box-shadow .2s ease'
            }}
          />

          <div>
            <div style={{fontWeight:'800'}}>
              {lang==='pl' ? p.name_pl : p.name_en}
            </div>

            {p.promotion_price != null && (
              <div style={{
                fontWeight:'800',
                color:'#d71920'
              }}>
                £{Number(p.promotion_price).toFixed(2)} / kg
              </div>
            )}
          </div>
        </button>
      ))}
    </div>
  </section>
)}
     <div style={{
      marginTop:'14px',
      textAlign:'center',
      fontSize:'15px',
      fontWeight:'700',
      color:'#7a1f1f'
    }}>
      🔥 {lang==='pl'
        ? 'Skorzystaj z promocji! Minimalna wartość zamówienia produktów promocyjnych wynosi £50.00.'
        : 'Take advantage of our promotions! The minimum order value for promotional products is £50.00.'}🔥
    </div> 
      <div className="category-nav" style={{
        margin:'18px 0 12px',
        background:'#6b3f2a',
        borderRadius:'12px',
        padding:'8px',
        overflowX:'auto',
        whiteSpace:'nowrap',
        WebkitOverflowScrolling:'touch'
      }}>
        <div style={{display:'flex',gap:'6px',width:'max-content'}}>
          {[
            ['ALL','WSZYSTKIE','ALL'],
            ['BALERONY','BALERONY','PORK NECKS'],
            ['BOCZKI','BOCZKI','BACON'],
            ['DROBIOWE','DROBIOWE','POULTRY'],
            ['KASZANKI','KASZANKI','BLOOD SAUSAGES'],
            ['KIEŁBASY','KIEŁBASY','SAUSAGES'],
            ['PASZTETY','PASZTETY','PÂTÉS'],
            ['POLĘDWICZKI','POLĘDWICZKI','TENDERLOINS'],
            ['SALCESONY','SALCESONY','HEAD CHEESE'],
            ['SCHABY','SCHABY','PORK LOINS'],
            ['SZYNKI','SZYNKI','HAMS'],
            ['WĘDZONKI','WĘDZONKI','SMOKED MEATS'],
            ['ŻEBERKA','ŻEBERKA','RIBS'],
            ['JAJKA','JAJKA','EGGS'],
            ['OSCYPKI','OSCYPKI','OSCYPEK CHEESE']
          ].map(([value,pl,en])=>
            <button
              key={value}
              type="button"
              onClick={()=>{setCategory(value);if(value==='ALL')setQ('')}}
              style={{
                border:'1px solid rgba(255,255,255,0.7)',
                borderRadius:'9px',
                padding:'9px 13px',
                background:category===value?'#fff':'transparent',
                color:category===value?'#d71920':'#fff',
                fontWeight:'800',
                fontSize:'13px',
                cursor:'pointer'
              }}
            >
              {lang==='pl'?pl:en}
            </button>
          )}
        </div>
      </div>

      <div className="toolbar">
        <input
          value={q}
          onChange={e=>setQ(e.target.value)}
          placeholder={
            lang==='pl'
              ?'Szukaj produktu…'
              :'Search products…'
          }
        />

        <span className="count">
          {filtered.length} produktów
        </span>
      </div>

      {loading
        ? <div className="empty">Ładowanie oferty…</div>
        : <section className="products">
            {ordered.map(p=>
              <Product
                key={p.id}
                p={p}
                lang={lang}
                add={add}
                cart={cart}
                user={user}
                setCart={setCart}
                onOpenDetails={setSelectedProduct}
              />
            )}
          </section>
      }
    </main>

    <ProductDetails p={selectedProduct} lang={lang} add={add} onClose={()=>setSelectedProduct(null)}/>

    <section id="kontakt" style={{
      maxWidth:'1180px',
      margin:'30px auto 0',
      padding:'0 16px 20px'
    }}>
      <div style={{
        padding:'18px',
        border:'2px solid #d71920',
        borderRadius:'14px',
        background:'#6b3f2a',
        color:'#fff',
        textAlign:'center'
      }}>
        <div style={{fontSize:'20px',fontWeight:'800',marginBottom:'8px'}}>
          📞 {lang==='pl'?'KONTAKT':'CONTACT'}
        </div>
        <div>
          📧 <a href="mailto:polskatradycja.orders@gmail.com" style={{color:'#fff',fontWeight:'800',textDecoration:'underline'}}>
            polskatradycja.orders@gmail.com
          </a>
        </div>
        <div style={{marginTop:'6px'}}>
          📱 <a href="tel:+447440613008" style={{color:'#fff',fontWeight:'800',textDecoration:'underline'}}>
            +44 7440 613008
          </a>
        </div>
      </div>
    </section>


    <footer>
      © POLSKA TRADYCJA · Zamówienia online
    </footer>
  </>
}

function ChristmasLights(){
  const bulbs=Array.from({length:22},(_,i)=>i)
  return <>
    <style>{`
      .pt-christmas-lights{position:fixed;top:0;left:0;right:0;height:25px;z-index:45;pointer-events:none;overflow:hidden}
      .pt-christmas-lights:before{content:"";position:absolute;left:-2%;right:-2%;top:-14px;height:34px;border-bottom:2px solid rgba(35,83,54,.9);border-radius:0 0 50% 50%;box-shadow:0 2px 2px rgba(0,0,0,.08)}
      .pt-christmas-bulb{position:absolute;top:7px;width:9px;height:12px;border-radius:50% 50% 45% 45%;background:var(--bulb);box-shadow:0 0 7px 2px var(--bulb);animation:ptTwinkle 2.4s ease-in-out infinite alternate}
      .pt-christmas-bulb:before{content:"";position:absolute;top:-3px;left:3px;width:3px;height:4px;background:#48634b;border-radius:1px}
      @keyframes ptTwinkle{from{opacity:.48;filter:brightness(.8)}to{opacity:1;filter:brightness(1.35)}}
      @media(prefers-reduced-motion:reduce){.pt-christmas-bulb{animation:none}}
    `}</style>
    <div className="pt-christmas-lights" aria-hidden="true">
      {bulbs.map(i=><span key={i} className="pt-christmas-bulb" style={{
        left:`${2+i*4.55}%`,
        '--bulb':['#e53935','#f6c453','#2e9d68','#6da8e8'][i%4],
        animationDelay:`${(i%6)*.27}s`
      }}/>)}
    </div>
  </>
}

function Snowfall(){
  const flakes=Array.from({length:65},(_,i)=>i)
  return <>
    <style>{`
      .pt-snow-layer{position:fixed;inset:0;z-index:40;pointer-events:none;overflow:hidden}
      .pt-snowflake{position:absolute;top:-24px;color:#fff;text-shadow:0 1px 3px rgba(70,80,90,.45);user-select:none;will-change:transform;animation:ptSnowFall linear infinite}
      @keyframes ptSnowFall{0%{transform:translate3d(0,-5vh,0) rotate(0deg)}50%{transform:translate3d(28px,52vh,0) rotate(180deg)}100%{transform:translate3d(-18px,110vh,0) rotate(360deg)}}
      @media(prefers-reduced-motion:reduce){.pt-snowflake{animation:none;display:none}}
    `}</style>
    <div className="pt-snow-layer" aria-hidden="true">
      {flakes.map(i=><span key={i} className="pt-snowflake" style={{
        left:`${(i*37)%100}%`,
        fontSize:`${10+(i%10)}px`,
        opacity:0.35+(i%5)*0.1,
        animationDuration:`${9+(i%8)}s`,
        animationDelay:`${-(i%13)}s`
      }}>❄</span>)}
    </div>
  </>
}

function LeafFall(){
  const leaves=Array.from({length:16});

  return <>
    <style>{`.autumn-leaves{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:9999}.autumn-leaf{position:absolute;top:-45px;width:18px;height:24px;opacity:.78;animation:autumnFall linear infinite;will-change:transform;background:#8b5a2b;clip-path:polygon(50% 0%,62% 14%,78% 10%,72% 27%,92% 35%,76% 43%,88% 58%,67% 58%,72% 77%,56% 70%,50% 100%,44% 70%,28% 77%,33% 58%,12% 58%,24% 43%,8% 35%,28% 27%,22% 10%,38% 14%)}.autumn-leaf::after{content:"";position:absolute;left:48%;top:18%;width:2px;height:68%;background:rgba(255,255,255,.35);transform:rotate(8deg);border-radius:2px}.autumn-leaf:nth-child(even){background:#c49a3a}.autumn-leaf:nth-child(3n){background:#a86f2d}.autumn-leaf:nth-child(1){left:4%;animation-duration:9s;animation-delay:-2s}.autumn-leaf:nth-child(2){left:11%;animation-duration:12s;animation-delay:-7s}.autumn-leaf:nth-child(3){left:18%;animation-duration:10s;animation-delay:-4s}.autumn-leaf:nth-child(4){left:27%;animation-duration:14s;animation-delay:-9s}.autumn-leaf:nth-child(5){left:35%;animation-duration:11s;animation-delay:-1s}.autumn-leaf:nth-child(6){left:43%;animation-duration:13s;animation-delay:-6s}.autumn-leaf:nth-child(7){left:51%;animation-duration:9s;animation-delay:-5s}.autumn-leaf:nth-child(8){left:59%;animation-duration:12s;animation-delay:-8s}.autumn-leaf:nth-child(9){left:67%;animation-duration:10s;animation-delay:-3s}.autumn-leaf:nth-child(10){left:75%;animation-duration:14s;animation-delay:-10s}.autumn-leaf:nth-child(11){left:83%;animation-duration:11s;animation-delay:-7s}.autumn-leaf:nth-child(12){left:91%;animation-duration:13s;animation-delay:-2s}.autumn-leaf:nth-child(13){left:15%;animation-duration:15s;animation-delay:-11s}.autumn-leaf:nth-child(14){left:31%;animation-duration:15s;animation-delay:-12s}.autumn-leaf:nth-child(15){left:64%;animation-duration:12s;animation-delay:-9s}.autumn-leaf:nth-child(16){left:88%;animation-duration:16s;animation-delay:-13s}@keyframes autumnFall{0%{transform:translate3d(0,-45px,0) rotate(0deg)}25%{transform:translate3d(42px,25vh,0) rotate(115deg)}50%{transform:translate3d(-35px,50vh,0) rotate(230deg)}75%{transform:translate3d(45px,75vh,0) rotate(320deg)}100%{transform:translate3d(-25px,110vh,0) rotate(420deg)}}@media(max-width:600px){.autumn-leaf{width:14px;height:19px;opacity:.62}}`}</style>
    <div className="autumn-leaves" aria-hidden="true">
      {leaves.map((_,i)=><span className="autumn-leaf" key={i}/>)}
    </div>
  </>
}

function ProductDetails({p,lang,add,onClose}){
  if(!p) return null
  const isEggProduct=/jajk|egg/i.test((p.name_pl||'')+' '+(p.name_en||''))
  const unit=p.unit==='kg'?'pcs':(p.unit||'pcs')
  const today=new Date().toISOString().slice(0,10)
  const promotionActive=p.is_promotion && (!p.promotion_from || p.promotion_from<=today) && (!p.promotion_to || p.promotion_to>=today) && p.promotion_price!=null
  const price=promotionActive?Number(p.promotion_price):Number(p.price)||0
  return <div className="mobile-detail-overlay" role="dialog" aria-modal="true" aria-label={lang==='pl'?'Szczegóły produktu':'Product details'} onClick={onClose}>
    <section className="mobile-detail-panel" onClick={e=>e.stopPropagation()}>
      <button type="button" className="mobile-detail-close" onClick={onClose} aria-label={lang==='pl'?'Zamknij':'Close'}>×</button>
      <img className="mobile-detail-image" src={p.image_url||imgFor(p.id)} onError={e=>{e.currentTarget.src='/images/logo.png'}} alt={p.name_pl||''}/>
      <div className="mobile-detail-content">
        {p.is_promotion && <div className="mobile-detail-promo">🔥 {lang==='pl'?'PROMOCJA':'SPECIAL OFFER'} 🔥</div>}
        <h2>{lang==='pl'?p.name_pl:p.name_en}</h2>
        <div className="mobile-detail-translation">{lang==='pl'?p.name_en:p.name_pl}</div>
        <div className="mobile-detail-price">
          {promotionActive && p.price!=null && <span className="mobile-detail-old-price">£{Number(p.price).toFixed(2)}</span>}
          <strong>{'£'+price.toFixed(2)}{!isEggProduct?' / '+(p.unit==='kg'?'kg':unit):''}</strong>
        </div>
        {p.approximate_weight && <p className="mobile-detail-weight">{lang==='pl'?'Przybliżona waga produktu:':'Approximate product weight:'} {p.approximate_weight}</p>}
        {p.unit==='kg' && !isEggProduct && <p className="mobile-detail-weight">{lang==='pl'?'Produkt jest ważony przed wysyłką. Cena końcowa zależy od rzeczywistej wagi.':'The product is weighed before dispatch. Final price depends on actual weight.'}</p>}
        <h3>{lang==='pl'?'Opis produktu':'Product description'}</h3>
        <p>{lang==='pl'?(p.description_pl||'Tradycyjny produkt POLSKA TRADYCJA.'):(p.description_en||'Traditional POLSKA TRADYCJA product.')}</p>
        <button type="button" className="mobile-detail-add" onClick={()=>{add(p,1,unit);onClose()}}>+ {lang==='pl'?'DODAJ DO KOSZYKA':'ADD TO BASKET'}</button>
      </div>
    </section>
  </div>
}
function Product({p,lang,add,cart,user,setCart,onOpenDetails}){
  const isMAProduct=(p.name_pl||'').trim().toUpperCase().startsWith('M.A')
  const isEggProduct=/jajk|egg/i.test(`${p.name_pl||''} ${p.name_en||''}`)
  const weightPriced=p.unit==='kg'
  const [qty,setQty]=useState(1)
  const [added,setAdded]=useState(false)
  const [unit,setUnit]=useState(weightPriced?'pcs':(p.unit||'pcs'))

  const openDetails=()=>{if(typeof window!=='undefined' && window.matchMedia('(max-width:650px)').matches) onOpenDetails?.(p)}

  const cartUnit=weightPriced?'pcs':unit
  const cartItem=cart.find(x=>x.id===p.id && x.unit===cartUnit)
  const cartQty=cartItem?.qty || 0

  const changeCartQty=(delta)=>{
    setCart(current=>{
      const i=current.findIndex(x=>x.id===p.id && x.unit===cartUnit)
      if(i<0) return current
      const next=[...current]
      const newQty=Number(next[i].qty||0)+delta
      if(newQty<=0){ next.splice(i,1); return next }
      next[i]={...next[i],qty:newQty}
      return next
    })
  }

  return <article id={`product-${p.id}`} className="card">
    <div
      className="photo mobile-detail-trigger"
      onClick={openDetails}
      role="button"
      tabIndex={0}
      onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openDetails()}}}
      aria-label={lang==='pl'?'Zobacz szczegóły produktu':'View product details'}
      style={{position:'relative',overflow:'visible'}}
    >
      {p.is_promotion && (
        <span className="sale-ribbon">
          🔥 {lang==='pl'?'PROMOCJA':'SPECIAL OFFER'}
        </span>
      )}
      <img
        src={p.image_url||imgFor(p.id)}
        onError={e=>{e.currentTarget.src='/images/logo.png'}}
        alt={p.name_pl}
        draggable={false}
        onContextMenu={e=>e.preventDefault()}
        style={{
          userSelect:'none',
          WebkitUserDrag:'none',
          borderRadius:'10px'
        }}
      />
    </div>
    <div className="info">
      <div className="names">
        <div>
          <div className="namepl mobile-detail-trigger" onClick={openDetails}>{lang==='pl'?p.name_pl:p.name_en}</div>
          <div className="nameen">{lang==='pl'?p.name_en:p.name_pl}</div>
        </div>
        {!isEggProduct && <span className="badge">{weightPriced?(lang==='pl'?'szt.':'pcs'):unit}</span>}
      </div>
      {isMAProduct && (
        <div style={{
          marginTop:'10px',
          marginBottom:'12px',
          padding:'10px 12px',
          border:'2px solid #e0ad25',
          borderRadius:'10px',
          background:'linear-gradient(135deg,#fff4bf 0%,#ffe28a 100%)',
          color:'#684700',
          textAlign:'center',
          boxShadow:'0 2px 7px rgba(150,105,0,.14)'
        }}>
          <div style={{fontWeight:'900',fontSize:'14px',letterSpacing:'.3px'}}>
            🕒 {lang==='pl'?'TOWAR NA SPECJALNE ZAMÓWIENIE':'SPECIAL ORDER ITEM'}
          </div>
          <div style={{marginTop:'4px',fontSize:'13px',fontWeight:'700',lineHeight:1.4}}>
            {lang==='pl'
              ? 'Zamówienia przyjmujemy do każdego czwartku do godz. 20:00.'
              : 'Orders are accepted every Thursday until 8:00 PM.'}
          </div>
        </div>
      )}
      <p className="desc">
        {lang==='pl'?(p.description_pl||'Tradycyjny produkt POLSKA TRADYCJA.'):(p.description_en||'Traditional POLSKA TRADYCJA product.')}
      </p>
{p.is_promotion && (
  <div className="promo-mobile-banner" style={{marginTop:'14px',marginBottom:'12px',padding:'12px 14px',border:'2px solid #e53935',borderRadius:'12px',background:'#fff1f1',textAlign:'center'}}>
    <div style={{fontSize:'20px',fontWeight:'800',color:'#d71920',letterSpacing:'0.5px'}}>
      🔥🔥 {lang==='pl'?'PROMOCJA':'SPECIAL OFFER'} 🔥🔥
    </div>
    {p.promotion_from && p.promotion_to && (
      <div style={{marginTop:'6px',fontSize:'14px',fontWeight:'700',color:'#b71c1c'}}>
        📅 {lang==='pl'?'Od':'From'}{' '}{p.promotion_from.split('-').reverse().join('.')} {' '}{lang==='pl'?'do':'to'}{' '}{p.promotion_to.split('-').reverse().join('.')}
      </div>
    )}
  </div>
)}
{p.is_promotion && p.promotion_from && p.promotion_to && (
  <div className="promotion-date">
    📅 {lang==='pl'?'Promocja do':'Offer until'} {p.promotion_to.split('-').reverse().join('.')}
  </div>
)}
{weightPriced && !isEggProduct && (
  <div className="weight-note">
    {lang==='pl'?'Cena za 1 kg. Produkt jest ważony przed wysyłką. Cena końcowa zależy od rzeczywistej wagi.':'Price per 1 kg. The product is weighed before dispatch. Final price depends on the actual weight.'}
  </div>
)}
      <div className="row">
        <div className="price">
          {p.is_promotion && p.promotion_price!=null ? (
            <>
              <span style={{textDecoration:'line-through',fontSize:'0.9em',opacity:0.6}}>
                {p.price!=null?`£${Number(p.price).toFixed(2)}`:'Cena ustalana indywidualnie'}
              </span>
              <br/>
              <span style={{color:'red',fontSize:'1.35em',fontWeight:'700'}}>£{Number(p.promotion_price).toFixed(2)}</span>
            </>
          ) : (p.price!=null?`£${Number(p.price).toFixed(2)}`:'Cena ustalana indywidualnie')}
          {!isEggProduct && <> {' / '}{weightPriced?'kg':unit}</>}
        </div>

      </div>

      {user && cartQty>0 && (
        <div style={{marginTop:'10px',marginBottom:'8px',padding:'9px 10px',border:'2px solid #d71920',borderRadius:'10px',background:'#fff5f5',color:'#7a1f1f',fontWeight:'800',display:'flex',alignItems:'center',justifyContent:'space-between',gap:'8px',flexWrap:'wrap'}}>
          <span>⚠️ {lang==='pl'?`Masz już w koszyku: ${cartQty} ${cartUnit==='pcs'?'szt.':cartUnit}`:`Already in cart: ${cartQty} ${cartUnit==='pcs'?'pcs':cartUnit}`}</span>
          <div style={{display:'flex',alignItems:'center',gap:'6px'}}>
            <button type="button" onClick={()=>changeCartQty(-1)} style={{width:'34px',height:'34px',border:'1px solid #6b3f2a',borderRadius:'8px',background:'#fff',fontSize:'20px',fontWeight:'900',cursor:'pointer'}} aria-label={lang==='pl'?'Zmniejsz ilość':'Decrease quantity'}>−</button>
            <span style={{minWidth:'34px',textAlign:'center',fontSize:'17px'}}>{cartQty}</span>
            <button type="button" onClick={()=>changeCartQty(1)} style={{width:'34px',height:'34px',border:'1px solid #6b3f2a',borderRadius:'8px',background:'#6b3f2a',color:'#fff',fontSize:'20px',fontWeight:'900',cursor:'pointer'}} aria-label={lang==='pl'?'Zwiększ ilość':'Increase quantity'}>+</button>
          </div>
        </div>
      )}

      {weightPriced && !isEggProduct && p.approximate_weight && (
        <div style={{marginTop:'8px',marginBottom:'8px',fontSize:'14px',fontWeight:'800',color:'#6b3f2a'}}>
          {lang==='pl'?'Przybliżona waga produktu:':'Approximate product weight:'} {p.approximate_weight}
        </div>
      )}
      <div className="qtyrow">
        <input type="number" min="1" step="1" value={qty} onChange={e=>setQty(e.target.value)}/>
        {!isEggProduct && <span className="unit-label">{weightPriced?(lang==='pl'?'szt.':'pcs'):unit}</span>}
        <button className="primary add" onClick={()=>{
          add(p,qty,weightPriced?'pcs':unit)
          setAdded(true)
          setTimeout(()=>setAdded(false),2500)
        }} style={{transition:'all 0.2s ease',transform:added?'scale(1.05)':'scale(1)'}}>
          {added?(lang==='pl'?'✅ Dodano do koszyka':'✅ Added to cart'):(lang==='pl'?'Dodaj do koszyka':'Add to cart')}
        </button>
      </div>
    </div>
  </article>
}
