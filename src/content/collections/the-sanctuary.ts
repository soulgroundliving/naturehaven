import type { Collection } from '@/data/collectionTypes';

// Collection 02 — The Sanctuary
// The bedroom, and the art of shutting the world out.
const collection: Collection = {
  slug: 'the-sanctuary',
  index: '02',
  title: {
    en: 'The Sanctuary',
    th: 'ห้องนอนที่เงียบสงบ',
  },
  essence: {
    en: 'Close the door and the city softens — a bedroom quieted detail by detail.',
    th: 'เมื่อประตูปิดลง โลกภายนอกก็เบาลงตาม — ห้องนอนที่เงียบจากรายละเอียดเล็ก ๆ',
  },
  manifesto: {
    en: 'The truest comfort of rest is silence, so we chased it point by point — an acoustic-sealed door, a floor with its own cushioning layer, a mattress built for real, uninterrupted sleep — to give the night back to you.',
    th: 'การพักที่ดีเริ่มจากความเงียบ เราจึงเก็บเสียงทีละจุด ตั้งแต่เทปกันเสียงรอบบานประตู พื้นที่มีชั้นโฟมซับในตัว ไปจนถึงที่นอนที่ให้หลับได้ยาว — ให้กลางคืนเงียบอย่างที่ควรเป็น',
  },
  hero: '/assets/room-view-in.jpg',
  heroAlt: {
    en: 'The bedroom looking toward the private balcony',
    th: 'ห้องนอนมองออกไปยังระเบียงส่วนตัว',
  },
  details: [
    {
      label: 'The Threshold',
      story: {"th":"ประตูช่วยลดเสียงจากทางเดิน มีแผนติดตั้งดิจิทัลล็อกก่อนเปิดโครงการ","en":"The door helps soften corridor sound; a digital lock is planned before opening."},
      title: { en: 'A door against the noise', th: 'ประตูที่ตัดเสียง' },
      body: {
        en: 'A UPVC door sealed with acoustic tape — close it and the corridor falls away. A digital door lock is planned before opening; the final model and connectivity are not yet confirmed.',
        th: 'บานประตู UPVC ติดเทปกันเสียงรอบวง ปิดสนิทแล้วเสียงจากทางเดินเบาลงทันที มีแผนติดตั้ง Digital Door Lock ก่อนเปิดให้เข้าอยู่ โดยรุ่นและการเชื่อมต่อยังไม่ยืนยัน',
      },
      spec: {
        en: 'Digital door lock planned · model and connectivity to be confirmed',
        th: 'มีแผนติดตั้งดิจิทัลล็อก · รุ่นและการเชื่อมต่อรอยืนยัน',
      },
    },
    {
      label: 'The Ground',
      story: {"th":"พื้นมีชั้นรองรับเพื่อลดเสียงกระแทกจากการเดิน","en":"An integrated underlay helps soften the sound of footsteps."},
      title: { en: 'A floor that walks quietly', th: 'พื้นที่เดินแล้วเงียบ' },
      body: {
        en: 'SPC flooring, 10 mm, in Oak White with an integrated foam underlay — soft underfoot, impact-quiet, kind to midnight walks.',
        th: 'พื้น SPC หนา 10 มม. สี Oak White มีชั้นโฟมซับเสียงในตัว — นุ่มใต้ฝ่าเท้า ซับแรงกระแทก เดินกลางดึกโดยไม่ปลุกทั้งห้อง',
      },
      spec: {
        en: 'SPC 10 mm — 0.5 wear layer + 9 core + 0.5 foam',
        th: 'SPC 10 มม. — wear layer 0.5 + core 9 + foam 0.5',
      },
    },
    {
      label: 'The Veil',
      story: {"th":"ม่านกัน UV แบบจับเลื่อน ไม่มีสายห้อย","en":"Hand-drawn UV-blocking curtains have no hanging cords."},
      title: { en: 'UV-blocking, without the cord', th: 'กัน UV ไม่มีสายห้อย' },
      body: {
        en: 'Deep-cream UV-blocking curtains mounted flush to the ceiling, on a cordless hand-drawn rail — cleaner to the eye, and safer for pets, in one decision.',
        th: 'ม่านโทนครีมเข้มกัน UV ติดตั้งชิดฝ้าเพื่อเก็บแสงลอดด้านบน รางแบบจับเลื่อน ไม่มีสายห้อย — เรียบตา และปลอดภัยกับน้อง ๆ',
      },
    },
    {
      label: 'The Masterpiece Bed',
      story: {"th":"เตียงมีหัวเตียงสำหรับนั่งพิง พร้อมแสงสลัวข้างที่นอน","en":"A headboard to lean against, with soft light beside the bed."},
      title: { en: 'The masterpiece bed', th: 'เตียงและหัวเตียง' },
      body: {
        en: 'A Sleep Happy Atlantis Pro V2 — ten inches of pocket springs built to a 25-year standard, breathable for the Thai climate — on a built-in bed with a metre-high full-wall headboard you can truly lean against, lit by a low striplight for the nights that don’t want the big lamp.',
        th: 'ที่นอน Sleep Happy รุ่น Atlantis Pro V2 พ็อกเก็ตสปริงหนา 10 นิ้ว มาตรฐานการใช้งาน 25 ปี ระบายอากาศดีเหมาะกับอากาศเมืองไทย วางบนเตียงบิวท์อินกรุหัวเตียงเต็มผนังสูง 1 เมตร — นั่งพิงอ่านหนังสือได้จริง วางของบนหัวเตียงได้ และมีไฟเส้นแสงสลัวสำหรับคืนที่ไม่อยากเปิดไฟดวงใหญ่',
      },
      spec: {
        en: 'Sleep Happy Atlantis Pro V2 · 10-inch pocket spring · 25-year standard · 1 m built-in headboard',
        th: 'Sleep Happy Atlantis Pro V2 · Pocket Spring 10 นิ้ว · มาตรฐานการใช้งาน 25 ปี · หัวเตียงบิวท์อินสูง 1 ม.',
      },
    },
    {
      label: 'The Air',
      story: {"th":"ดูแลแอร์ตามรอบ: ห้องทั่วไป 12 เดือน ห้องเลี้ยงสัตว์ 6 เดือน","en":"A/C service: every 12 months for standard rooms, every 6 months for pet rooms."},
      title: { en: 'Cool air, easily kept', th: 'ความเย็นที่ดูแลง่าย' },
      body: {
        en: '12,000 BTU of cooling, chosen for easy self-cleaning — with professional service every twelve months for standard rooms and every six months for pet rooms, or sooner after inspection.',
        th: 'เครื่องปรับอากาศ 12,000 BTU เลือกรุ่นที่เน้นถอดล้างง่าย ดูแลเบื้องต้นได้ด้วยตัวเอง และเราล้างใหญ่ให้ตามรอบ ห้องทั่วไปทุก 12 เดือน ห้องเลี้ยงสัตว์ทุก 6 เดือน หรือเร็วกว่านั้นตามผลการตรวจ',
      },
    },
  ],
};

export default collection;
