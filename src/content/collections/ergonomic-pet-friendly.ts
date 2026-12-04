import type { Collection } from '@/data/collectionTypes';

// Collection 03 — Ergonomic & Pet-Friendly
// The hidden details: every distance calculated for two species.
const collection: Collection = {
  slug: 'ergonomic-pet-friendly',
  index: '03',
  title: {
    en: 'Ergonomic & Pet-Friendly',
    th: 'ออกแบบเพื่อคนและสัตว์เลี้ยง',
  },
  essence: {
    en: 'Every centimetre calculated — for the people and the animals who share it.',
    th: 'คิดทุกระยะ เพื่อคนและสัตว์เลี้ยงที่อยู่บ้านเดียวกัน',
  },
  manifesto: {
    en: 'This home has two species of resident. So every distance is calculated — the height of a chair, the sightline from the bed, the position of a switch — precise for your body, and safe for their curiosity, at the same time.',
    th: 'บ้านหลังนี้มีผู้อยู่อาศัยทั้งคนและสัตว์เลี้ยง เราจึงคำนวณทุกระยะ — ความสูงของเก้าอี้ ระดับสายตาจากเตียง ตำแหน่งของสวิตช์ — ให้พอดีกับตัวคุณ และปลอดภัยกับความซนของน้อง ๆ',
  },
  hero: '/assets/room-view-out.jpg',
  heroAlt: {
    en: 'Looking out from the bedroom — the 3-metre desk, quiet storage cabinet and built-ins in one view',
    th: 'มุมมองออกจากห้องนอน — เห็นโต๊ะยาว 3 เมตร ตู้เก็บของ และตู้บิวท์อินในภาพเดียว',
  },
  details: [
    {
      label: 'The 3-Metre Worktop',
      story: {"th":"โต๊ะยาวปลายเตียงเป็นทั้งมุมทำงานและที่วางของในชีวิตประจำวัน","en":"A long desk at the foot of the bed serves work and daily belongings."},
      title: { en: 'The three-metre worktop', th: 'โต๊ะปลายเตียงยาว 3 เมตร' },
      body: {
        en: 'A steel-reinforced built-in desk runs the full width of the room, topped in HMR laminate by Formica, with a chair for everyday work. The desk also gives a TV or projector a place opposite the bed.',
        th: 'โต๊ะบิวท์อินเสริมโครงเหล็กยาวตลอดปลายเตียง ผิวลามิเนต HMR โดย Formica พร้อมเก้าอี้สำหรับนั่งทำงาน โต๊ะยังเป็นที่วางทีวีหรือโปรเจกเตอร์ตรงข้ามเตียงได้',
      },
      spec: {
        en: '3 m long · steel-reinforced · HMR + Formica',
        th: 'ยาว 3 ม. · เสริมโครงเหล็ก · HMR + Formica',
      },
    },
    {
      label: 'The Landing',
      story: {"th":"กุญแจ รองเท้า และของใช้มีที่เก็บอยู่ใกล้ประตู","en":"Keys, shoes and everyday supplies have a place beside the door."},
      title: { en: 'The landing cabinet', th: 'ตู้ใบแรกที่ประตู' },
      body: {
        en: 'A ceiling-height cabinet at the door: three open shelves above for keys, books and pet food; a three-tier shoe rack below, floated 10 cm off the floor so hurried mornings never stub a toe. The three entrance switches sit flush in the cabinet face.',
        th: 'ตู้บิวท์อินชิดฝ้าข้างประตู ครึ่งบนวางของ 3 ชั้น — กุญแจ หนังสือ อาหารของน้อง ๆ — ครึ่งล่างเป็นชั้นรองเท้า 3 ชั้นกว้าง 60 ซม. ยกลอยจากพื้น 10 ซม. จะได้ไม่เตะชนตอนรีบออกจากบ้าน สวิตช์ไฟทางเข้า 3 จุดฝังเรียบไปกับตัวตู้',
      },
    },
    {
      label: 'The Wardrobe',
      story: {"th":"แยกพื้นที่แขวน พับ และเก็บของตามฤดูกาลไว้ในตู้เดียว","en":"Hanging, folded and seasonal belongings share one full-height wardrobe."},
      title: { en: 'The full-height wardrobe', th: 'ตู้เสื้อผ้าเต็มผนัง' },
      body: {
        en: 'A 150 × 240 cm three-door wardrobe to the ceiling — blanket storage above, a full hanging rail, four drawers for the personal things — with a full-length mirror alongside for the last look before leaving.',
        th: 'ตู้เสื้อผ้า 150 × 240 ซม. สามบานชิดฝ้า — ชั้นบนสุดเก็บผ้าห่มและของตามฤดู ราวแขวนเต็มช่วง ลิ้นชัก 4 บานสำหรับของส่วนตัว และข้างตู้คือกระจกเต็มตัว สำหรับมองความเรียบร้อยก่อนออกจากบ้าน',
      },
      spec: {
        en: 'HMR + laminate throughout',
        th: 'HMR + Laminate ทั้งเซ็ต',
      },
    },
    {
      label: 'The Quiet Cabinet',
      story: {"th":"มีมุมตู้เย็น ไมโครเวฟ และตู้เก็บของ ทำอาหารเบา ๆ ได้ตามเงื่อนไข สูบบุหรี่เฉพาะพื้นที่ที่จัดไว้","en":"A corner for the fridge, microwave and storage. Light cooking follows the conditions below; smoking is only in the designated area."},
      conditions: {
        th: 'ในห้องไม่มีเตาติดตั้ง นำเตาไฟฟ้าหรือเตาแม่เหล็กไฟฟ้า 1 หัว กำลังไม่เกิน 1,500 วัตต์มาทำอาหารเบา ๆ ได้ ไม่อนุญาตเตาแก๊ส เตาปิ้งย่าง การทอดน้ำมันมาก หรืออาหารที่มีควันและกลิ่นแรง สูบบุหรี่ได้เฉพาะพื้นที่ที่โครงการจัดไว้',
        en: 'No hob is installed. You may bring one electric or induction hob up to 1,500 W for light cooking. Gas, grills, heavy-oil frying, strong smoke and odours are not allowed. Smoking is limited to the designated area.',
      },
      title: { en: 'The quiet corner', th: 'มุมตู้เย็นเสียงเบา' },
      body: {
        en: 'A refrigerator — set off the bed’s end with a 90 cm walkway. Beside it, a multi-purpose storage cabinet: two grooved doors that open toward the centre, two internal shelves, and a countertop sized for a microwave — for kitchen items or everyday belongings. Light cooking is subject to the conditions below; smoking is only allowed in the designated area.',
        th: 'ตู้เย็นแยกช่องแช่แข็ง ระบบอินเวอร์เตอร์ เสียงเบา ประหยัดไฟ ตั้งเยื้องปลายเตียง เว้นทางเดินกว้าง 90 ซม. ข้างกันคือตู้เก็บของอเนกประสงค์ บานเซาะร่อง 2 บานเปิดเข้าหากึ่งกลาง ข้างในมีชั้นวาง 2 ชั้น ด้านบนเป็นเคาน์เตอร์วางไมโครเวฟ ใช้เก็บของครัวหรือของใช้ส่วนตัวก็ได้ ทำอาหารเบา ๆ ได้ตามเงื่อนไขด้านล่าง และสูบบุหรี่ได้เฉพาะพื้นที่ที่จัดไว้ให้',
      },
    },
    {
      label: 'The Touchpoints',
      story: {"th":"บานเปิดนุ่มและจุดชาร์จข้างเตียงช่วยให้กิจวัตรง่ายขึ้น","en":"Soft-close doors and bedside charging make small routines easier."},
      title: { en: 'The daily touchpoints', th: 'จุดที่มือแตะทุกวัน' },
      body: {
        en: 'Every built-in is faced in Formica one shade deeper than the floor, on soft-close hardware throughout. Switches are Schneider AvatarOn A, mounted high beyond a pet’s reach; beside the bed, an ArtDNA panel gathers switch, socket and charging port in one place — the phone charges without leaving the bed.',
        th: 'บิวท์อินทั้งห้องปิดผิว Formica โทนเข้มกว่าสีพื้นหนึ่งระดับ บานเปิดนุ่มแบบ soft-close ทุกบาน สวิตช์ Schneider AvatarOn A สีขาว ติดตั้งยกสูงจากพื้นให้พ้นมือ (และเท้า) ของน้อง ๆ ส่วนข้างหัวเตียงคือแผง ArtDNA ที่รวมสวิตช์ ปลั๊ก และพอร์ตชาร์จไว้ในจุดเดียว — ชาร์จโทรศัพท์ได้โดยไม่ต้องลุกจากเตียง',
      },
      spec: {
        en: 'Formica throughout · soft-close everywhere · Schneider AvatarOn A · ArtDNA bedside',
        th: 'Formica ทั้งห้อง · soft-close ทุกบาน · Schneider AvatarOn A · ArtDNA หัวเตียง',
      },
    },
  ],
};

export default collection;
