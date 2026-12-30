import type { CSSProperties, ReactNode } from "react";
import { Live } from "@/components/live.tsx";
import { icons, marks } from "@/lib/icons.ts";
import { asset, DMG, EXE, latestVersion, RELEASES, REPO } from "@/lib/site.ts";

// Copy, Thai and English side by side. Thai follows the app's own wording: casual, and network terms (Gateway, DNS, Admin) stay English.
// A Thai phrase stays whole: lines break at the spaces between phrases, never inside one.
const T = ({ th, en }: { th: ReactNode; en: ReactNode }) => (
  <>
    <span lang="th">{typeof th === "string" ? th.split(" ").map((w, i) => [i > 0 && " ", <span className="w" key={i}>{w}</span>]) : th}</span>
    <span lang="en">{en}</span>
  </>
);

// One state of Octet in both themes and languages; only the one that shows is downloaded. scripts/pictures.mjs takes them.
const Shot = ({ s, th, en }: { s: string; th: string; en: string }) => (["dark", "light"] as const).flatMap(t => ([["th", th], ["en", en]] as const).map(([l, alt]) => (
  <img key={t + l} className={`on-${t}`} lang={l} src={asset(`/pics/${s}-${t}-${l}.webp`)} alt={alt} width={520} height={548} loading="lazy" decoding="async" />
)));

const Mark = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
const Gets = ({ children }: { children?: ReactNode }) => (
  <div className="gets">
    <a className="big win-get" href={EXE}><Mark d={marks.win} /><b><T th="โหลดสำหรับ Windows" en="Download for Windows" /></b><small><T th="ไฟล์เดียว ไม่ต้องติดตั้ง" en="One file, no installer" /></small></a>
    <a className="big mac" href={DMG}><Mark d={marks.mac} /><b><T th="โหลดสำหรับ Mac" en="Download for Mac" /></b><small><T th="macOS 11 ขึ้นไป" en="macOS 11 or later" /></small></a>
    {children}
  </div>
);

// A heading, a few lines, and Octet doing it (components/live.tsx plays the script named s).
// y: how far down the window the close-up sits; at: which part of the wallpaper is behind it.
type OneProps = { s: string; kind?: "flip" | "broad"; y: number; at?: string; alt: [string, string]; title: ReactNode; children: ReactNode };
const One = ({ s, kind, y, at, alt, title, children }: OneProps) => (
  <section className={kind === "broad" ? "one broad" : `one wrap ${kind ?? ""}`}>
    <div className={kind === "broad" ? "wrap" : undefined}><h2>{title}</h2>{children}</div>
    <div className="pic"><div className="frame" data-s={s} style={{ "--y": y, "--at": at } as CSSProperties}><div className="win"><Shot s={s} th={alt[0]} en={alt[1]} /></div></div></div>
  </section>
);

const Small = ({ d, title, children }: { d: string; title: ReactNode; children: ReactNode }) => (
  <li><svg viewBox="0 0 256 256" aria-hidden="true"><path d={d} /></svg><h3>{title}</h3><p>{children}</p></li>
);
const Ask = ({ q, open, children }: { q: ReactNode; open?: boolean; children: ReactNode }) => <details open={open}><summary>{q}</summary><p>{children}</p></details>;

export default async function Page() {
  const version = await latestVersion();
  return (
    <>
      <nav aria-label="Octet"><div className="wrap">
        <a className="brand" href="#"><img src={asset("/logo.webp")} width={28} height={28} alt="" />Octet</a>
        <a className="sec" href="#features"><T th="ทำอะไรได้" en="Features" /></a>
        <a className="sec" href="#ask"><T th="คำถามที่พบบ่อย" en="FAQ" /></a>
        <a className="sec" href={REPO}>GitHub</a>
        <span className="gap" />
        <button id="theme"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M12 3.800a8.200 8.200 0 0 1 0 16.400z" fill="currentColor" /></svg><span className="sr"><T th="สลับสว่างหรือมืด" en="Light or dark" /></span></button>
        <button id="lang"><span className="if-th">English</span><span className="if-en">ไทย</span></button>
        <a className="cta" href="#download"><T th="ดาวน์โหลด" en="Download" /></a>
      </div></nav>

      <main>
        <section className="hero wrap">
          <h1>Octet</h1>
          <p className="what"><T th="โปรแกรมเปลี่ยน IP และ DNS ในไม่กี่วินาที" en="Change your IP and DNS in seconds" /></p>
          <p className="free"><T th="ฟรี โอเพนซอร์ส และไม่เก็บข้อมูลการใช้งาน" en="Free, open source, and no tracking" /></p>
          <Gets><a className="big" href={REPO}><Mark d={marks.git} /><b>GitHub</b><small><T th="ดูโค้ดทั้งหมดได้" en="Read all the code" /></small></a></Gets>
          <div className="stage"><div className="live"><Shot s="start" th="หน้าต่าง Octet หน้า IP & DNS" en="The Octet window on IP & DNS" /><iframe title="Octet" /></div></div>
          <p className="try"><T th="ตัวนี้กดเล่นได้ ใช้ข้อมูลตัวอย่าง ไม่แตะเน็ตของคุณ" en="You can use this one. It runs on sample data and leaves your network alone." /></p>
        </section>

        <div id="features">
          <One s="profiles" y={-169} alt={["รายการโปรไฟล์ใน Octet", "The profile list in Octet"]} title={<T th="จำค่าของแต่ละที่ไว้ให้" en="Remembers every place" />}>
            <p><T th="บันทึก IP ของบ้าน ออฟฟิศ หรือไซต์งานไว้เป็นโปรไฟล์ ไปถึงที่ไหนก็เลือกชื่อที่นั่น ไม่ต้องพิมพ์ใหม่"
              en="Save the settings for home, the office or a job site. When you get there, pick its name. Nothing to type again." /></p>
          </One>
          <One s="clash" kind="flip" y={-115} alt={["Octet เตือนว่า IP นี้มีเครื่องอื่นใช้อยู่", "Octet warning that the address is in use"]} title={<T th="บอกก่อน ถ้า IP ซ้ำ" en="Warns you before a clash" />}>
            <p><T th="ก่อนเปลี่ยน Octet เช็กให้ว่ามีเครื่องอื่นใช้ IP นี้อยู่ไหม ถ้ามีก็บอกว่าเป็นเครื่องไหน จะได้ไม่หลุดทั้งคู่"
              en="Before it changes anything, Octet checks whether another device already has the address, and tells you which one." /></p>
          </One>
          <One s="scan" kind="broad" y={-169} at="70% 60%" alt={["ตารางทุก IP ในวง", "Every address on the network as a grid"]} title={<T th="เห็นทุกเครื่องในวง" en="See every device around you" />}>
            <p><T th="สแกนทั้งวงในหน้าเดียว ช่องสีฟ้าคือ IP ที่มีคนใช้ กดช่องไหนก็เห็นยี่ห้อ MAC และ port ที่เปิดอยู่"
              en="The whole network on one page. A blue square is an address in use. Click it for the maker, the MAC and its open ports." /></p>
          </One>
          <One s="port" kind="flip" y={36} at="20% 10%" alt={["Octet แสดง 10WIN, ether5, VLAN 10", "Octet showing 10WIN, ether5, VLAN 10"]} title={<T th="รู้ว่าสายเสียบอยู่ port ไหน" en="Know which port the cable is in" />}>
            <p><T th="เสียบสาย LAN แล้วดูที่มุมขวาบน Octet บอกชื่อ Switch, port และ VLAN ให้ ไม่ต้องไล่สายที่ตู้"
              en="Plug in and look at the top right: the switch, the port and the VLAN. No tracing cables at the rack." /></p>
            <p className="need"><T th="ใช้ได้บน Windows ที่ติดตั้ง Npcap ไว้" en="On Windows, with Npcap installed" /></p>
          </One>
          <One s="speed" y={-10} at="60% 20%" alt={["หน้าวัดความเร็ว", "The speed test"]} title={<T th="วัดความเร็วเน็ตได้ในตัว" en="Slow? Measure it" />}>
            <p><T th="ดู ping แบบสดได้ด้วย วัดผ่าน Wi-Fi หรือสายที่คุณเลือกเท่านั้น จะได้รู้ว่าช้าที่ตรงไหน"
              en="A speed test and a live ping are built in. They go out the Wi-Fi or cable you picked and no other, so you know which one is slow." /></p>
          </One>
        </div>

        <section className="more wrap"><h2><T th="เรื่องเล็กที่ใช้ทุกวัน" en="Small things you'll use daily" /></h2><ul>
          <Small d={icons.tray} title={<T th="สลับจากข้างนาฬิกา" en="Switch from the tray" />}><T th="เลือกโปรไฟล์จากไอคอนใน tray หรือ Shortcut บนเดสก์ท็อป (Windows)" en="Pick a profile from the tray icon or a desktop shortcut, on Windows" /></Small>
          <Small d={icons.clipboard} title={<T th="วางบรรทัดเดียว ได้ครบชุด" en="Paste one line, fill it all" />}><T th="คัดลอกค่าทั้งชุดจากเครื่องหนึ่ง ไปวางอีกเครื่องได้" en="Copy a whole setup on one computer and paste it on another" /></Small>
          <Small d={icons.globe} title={<T th="DNS ยอดนิยมมีให้เลือก" en="Well-known DNS, ready" />}><T th="Google, Cloudflare, Quad9, AdGuard และอื่น ๆ" en="Google, Cloudflare, Quad9, AdGuard and more" /></Small>
          <Small d={icons.plugs} title={<T th="แชร์เน็ตจากโน้ตบุ๊ก" en="Share your internet" />}><T th="ให้เราเตอร์หรืออีกเครื่องออกเน็ตผ่านเครื่องนี้" en="Give a router or another PC this laptop's connection" /></Small>
          <Small d={icons.stack} title={<T th="หลาย IP ในอะแดปเตอร์เดียว" en="Several addresses at once" />}><T th="เพิ่ม IP และ Gateway ได้หลายชุด" en="Add more addresses and gateways to one adapter" /></Small>
          <Small d={icons.translate} title={<T th="ไทยและอังกฤษ" en="English and Thai" />}><T th="สลับได้ในตั้งค่า มีทั้งธีมสว่างและมืด" en="Switch in Settings, in a light or dark theme" /></Small>
        </ul></section>

        <section className="ask wrap" id="ask"><h2><T th="คำถามที่พบบ่อย" en="Questions people ask" /></h2><div>
          <Ask open q={<T th="ทำไม Windows เตือนตอนเปิดครั้งแรก" en="Why does Windows warn me the first time?" />}>
            <T th="เพราะ Octet ยังไม่ได้ซื้อใบรับรองผู้พัฒนา ให้กด More info แล้วเลือก Run anyway ส่วน Mac ไปที่ System Settings, Privacy & Security แล้วกด Open Anyway"
              en="Octet has no paid developer certificate yet. Choose More info, then Run anyway. On a Mac, open System Settings, then Privacy & Security, and press Open Anyway." />
          </Ask>
          <Ask q={<T th="ใช้กับเครื่องรุ่นไหนได้บ้าง" en="Which computers does it run on?" />}>
            <T th="Windows 11 เปิดใช้ได้เลย Windows 10 ต้องมี WebView2 ซึ่งเครื่องส่วนใหญ่มีอยู่แล้ว ส่วน Mac ใช้ได้ตั้งแต่ macOS 11 ทั้ง Apple silicon และ Intel"
              en="Windows 11 as is. Windows 10 needs WebView2, which most PCs already have. On a Mac, macOS 11 or later, Apple silicon or Intel." />
          </Ask>
          <Ask q={<T th="ต้องใช้สิทธิ์ Admin ไหม" en="Does it need admin rights?" />}><T th="เปิดดูได้โดยไม่ต้องใช้ จะขอเฉพาะตอนที่เปลี่ยนค่าจริง" en="Not to open it. It asks only when it changes something." /></Ask>
          <Ask q={<T th="Octet ส่งข้อมูลอะไรออกไปบ้าง" en="What does Octet send out?" />}>
            <T th="ไม่เก็บข้อมูลการใช้งาน จะออกอินเทอร์เน็ตก็ต่อเมื่อคุณดู IP สาธารณะ วัดความเร็ว ตรวจอัปเดต หรือกดส่งความเห็น"
              en="No usage data. It goes online only when you look up your public IP, run a speed test, check for updates or send feedback." />
          </Ask>
          <Ask q={<T th="รู้ได้ยังไงว่าไฟล์เป็นของแท้" en="How do I know the file is genuine?" />}>
            <T th="ทุกไฟล์สร้างบน GitHub จากโค้ดที่เปิดให้ดู และมีไฟล์ .sha256 ไว้เทียบ" en="Every file is built on GitHub from the public code and comes with a .sha256 file to compare." />{" "}
            <a href={`${REPO}#good-to-know`}><T th="ดูวิธีเทียบ" en="See how" /></a>
          </Ask>
        </div></section>

        <section className="end" id="download"><div>
          <h2><T th="ดาวน์โหลด Octet" en="Get Octet" /></h2>
          {version && <p><T th="เวอร์ชัน" en="Version" /> <span data-version="">{version.replace(/^v/, "")}</span></p>}
          <Gets />
          <p className="hint"><a href="#ask"><T th="Windows เตือนตอนเปิดครั้งแรก ทำยังไง" en="Windows warns you the first time? Here is why" /></a></p>
        </div></section>
      </main>

      <footer><div className="wrap">
        <a href={REPO}>GitHub</a><a href={RELEASES}>Releases</a><a href={`${REPO}/blob/main/LICENSE`}>MIT License</a>
        <span><T th="ได้แรงบันดาลใจจาก" en="Inspired by" /> <a href="https://github.com/KurtisLiggett/Simple-IP-Config">Simple IP Config</a></span>
      </div></footer>
      <Live />
    </>
  );
}
