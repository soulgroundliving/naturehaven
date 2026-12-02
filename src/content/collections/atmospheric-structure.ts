import type { Collection } from '@/data/collectionTypes';

// Collection 01 — Atmospheric & Structure
// The building, the orientation, and the air itself.
const collection: Collection = {
  slug: 'atmospheric-structure',
  index: '01',
  title: {
    en: 'Atmospheric & Structure',
    th: 'ห้องที่วางตามทางลม',
  },
  essence: {
    en: '25.2 m² set on the north–south wind line — nature does the quiet work.',
    th: 'ห้อง 25.2 ตร.ม. ที่วางตัวตามแนวลมเหนือ–ใต้ — ให้ลมช่วยดูแลห้องอย่างเงียบ ๆ',
  },
  manifesto: {
    en: 'Before the first material was chosen, we chose the direction of the wind. Every residence sits on a north–south line — the door receives the breeze, the balcony releases it — and the whole is wrapped in a structure and a paint that are safe to breathe, for every life in the room.',
    th: 'ก่อนจะเลือกวัสดุชิ้นแรก เราเลือกทิศของลมก่อน ห้องทุกห้องวางตัวในแนวเหนือ–ใต้ ประตูรับลมเข้า ระเบียงปล่อยลมออก อากาศจึงหมุนเวียนเองตลอดปี แล้วจึงเลือกโครงสร้างและสีที่ปลอดภัยต่อลมหายใจของทุกชีวิตในห้อง',
  },
  hero: '/assets/corridor-approach.jpg',
  heroAlt: {
    en: 'The building corridor — warm recessed light, room entrances, open to the breeze and greenery',
    th: 'โถงทางเดินของอาคาร — ไฟโทนอุ่น ทางเข้าห้องพัก เปิดรับลมและแนวต้นไม้',
  },
  details: [
    {
      label: 'The Orientation',
      story: {"th":"ประตูและระเบียงวางแนวเหนือ–ใต้ เพื่อให้ห้องเปิดรับลม","en":"The north–south entrance and balcony give the room a path for air."},
      title: { en: 'Planned around the wind', th: 'วางผังตามทิศลม' },
      body: {
        en: 'The entrance faces north, the balcony south — aligned with Bangkok’s prevailing breeze, so air moves straight through the room all year. The room stays open and fresh without leaning on machines.',
        th: 'ประตูทางเข้าหันทิศเหนือ ระเบียงหันทิศใต้ — ตรงแนวลมประจำของกรุงเทพฯ พอดี ลมจึงไหลผ่านห้องได้ตรง ๆ ตลอดทั้งปี ห้องโปร่ง ไม่อับ โดยไม่ต้องเปิดแอร์ตลอดเวลา',
      },
      // OWNER VERIFICATION REQUIRED (2026-09-12): bedroom dimensions and
      // ceiling height below are estimated/design figures, not yet measured
      // from the completed physical room. Do not promote into
      // propertyFacts.ts as a verified fact until confirmed post-construction.
      spec: {
        en: '25.2 m² rectangular plan · bedroom 3.5 × 5.6 m · 2.40 m ceiling',
        th: '25.2 ตร.ม. สี่เหลี่ยมผืนผ้า · ห้องนอน 3.5 × 5.6 ม. · ฝ้าสูง 2.40 ม.',
      },
    },
    {
      label: 'The Envelope',
      story: {"th":"ผนังและฝ้าช่วยลดความร้อนตั้งแต่โครงสร้างของห้อง","en":"Walls and ceilings help temper heat at the structure itself."},
      title: { en: 'A wall that keeps the heat out', th: 'ผนังที่ช่วยกันร้อน' },
      body: {
        en: 'Aerated lightweight-block walls slow the heat before it ever enters; a gypsum ceiling closes the envelope. The room is cool by construction — not only by compressor.',
        th: 'ผนังอิฐมวลเบาหน่วงความร้อนได้ดีกว่าอิฐทั่วไป ปิดฝ้าด้วยยิปซัม — ห้องจึงเย็นตั้งแต่ระดับโครงสร้าง ไม่ใช่แค่จากแอร์',
      },
      spec: {
        en: 'AAC lightweight block · gypsum ceiling',
        th: 'อิฐมวลเบา · ฝ้ายิปซัม',
      },
    },
    {
      label: 'The Finish',
      story: {"th":"โทนขาว–ครีมให้ห้องสว่างและเข้ากับวัสดุธรรมชาติ","en":"Soft cream and white keep the room bright beside natural tones."},
      title: { en: 'A finish that is safe to breathe', th: 'สีที่ปลอดภัยต่อลมหายใจ' },
      body: {
        en: 'Inside and out, Nippon Green Grade in a soft white-cream — semi-gloss to matte, low-odour, and safe for both you and your animals from the first day you move in.',
        th: 'ทั้งภายในและภายนอกใช้สี Nippon รุ่น Green Grade โทนขาว-ครีม กึ่งเงา-ด้าน กลิ่นอ่อน ปลอดภัยกับคุณและสัตว์เลี้ยง ตั้งแต่วันแรกที่ย้ายเข้า',
      },
      spec: {
        en: 'Nippon Paint Green Grade · semi-gloss / matte · interior + exterior',
        th: 'Nippon Paint Green Grade · กึ่งเงา / ด้าน · ภายใน + ภายนอก',
      },
    },
    {
      label: 'The Light',
      story: {"th":"เลือกเปิดไฟตามโซน และปรับโทนแสงให้เข้ากับช่วงวัน","en":"Light different zones and choose a tone for each part of the day."},
      title: { en: 'Light that follows your day', th: 'แสงที่ปรับตามจังหวะชีวิต' },
      body: {
        en: 'Four corner LED downlights switch in pairs, and the central lamp shifts across three colour temperatures by its own remote, from anywhere in the room — work light to bedtime warmth.',
        th: 'ดาวน์ไลท์ LED 4 จุดตามมุมห้อง เปิดเป็นคู่ได้ตามโซน และโคมกลางห้องปรับแสงได้ 3 โทน สั่งด้วยรีโมทเฉพาะได้จากทุกมุมห้อง — จากแสงทำงานตอนบ่าย ถึงแสงอุ่นก่อนนอน',
      },
    },
    {
      label: 'The Invisible Grid',
      story: {"th":"เตรียมจุดปลั๊กและสายไว้สำหรับการใช้ชีวิตประจำวัน","en":"Power and connections are planned around everyday use."},
      title: { en: 'The grid you never see', th: 'โครงข่ายที่เดินสายไว้ให้แล้ว' },
      body: {
        en: 'Outlets in every corner of the room, plus pre-run wiring for private Wi-Fi and a LAN line for the television. Little to drill, nothing to trail across the floor.',
        th: 'ปลั๊กไฟครบทุกมุมห้อง พร้อมเดินสายรองรับ Wi-Fi ส่วนตัว และสาย LAN สำหรับทีวี — จะติดตั้งอะไรภายหลัง ก็แทบไม่ต้องเจาะหรือเดินสายใหม่',
      },
    },
    {
      label: 'The Approach',
      story: {"th":"ทางเดินมีแสงโทนอุ่น ส่วนที่จอดรถจัดสรรตามความจุพื้นที่","en":"Warm lighting guides the corridor; parking is allocated subject to capacity."},
      title: { en: 'The way home', th: 'เส้นทางกลับบ้าน' },
      // OWNER VERIFICATION REQUIRED (2026-09-12): "covered parking" below is
      // not yet verified — the actual completed parking condition doesn't
      // exist yet. Do not canonicalize "covered" into propertyFacts.ts
      // (which already correctly states only the verified space count).
      body: {
        en: 'A 1.6-metre corridor in soft cream tile, warm recessed light along the way, access-key entry, CCTV and perimeter lighting through the night — and covered parking around the building for registered residents, on a first-come, first-served basis.',
        th: 'ทางเดินในอาคารกว้าง 1.6 เมตร ปูกระเบื้องโทนครีมเงานวล มีไฟโทนอุ่นฝังตามทาง ประตูอาคารเปิดด้วยคีย์ของผู้พักอาศัย กล้องวงจรปิดและไฟรอบอาคารเปิดไว้ตลอดคืน ส่วนที่จอดรถมีหลังคารอบอาคาร สำหรับผู้พักอาศัยที่ลงทะเบียน มาก่อนได้จอดก่อน',
      },
    },
  ],
};

export default collection;
