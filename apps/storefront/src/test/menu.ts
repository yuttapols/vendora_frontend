import type { Menu } from '@vendora/api-client';

const IMG = 'https://res.cloudinary.com/demo/image/upload';

/** Shaped like the real response: fields without a value are left out of the JSON. */
export function menuFixture(): Menu {
  return {
    locale: 'th',
    categories: [
      {
        id: 1,
        name: 'กาแฟ',
        products: [
          {
            id: 101,
            name: 'ลาเต้เย็น',
            description: 'นมสดกับเอสเปรสโซ',
            priceSatang: 6500,
            imageUrl: `${IMG}/t_product_1200/f_auto/q_auto/v1/latte`,
            thumbnailUrl: `${IMG}/t_product_400/f_auto/q_auto/v1/latte`,
            orderable: true,
            soldOut: false,
            optionGroups: [
              {
                id: 11,
                name: 'ความหวาน',
                minSelect: 1,
                maxSelect: 1,
                options: [
                  { id: 9001, name: 'หวานน้อย', priceDeltaSatang: 0, available: true },
                  { id: 9002, name: 'หวานมาก', priceDeltaSatang: 0, available: false },
                ],
              },
              {
                id: 12,
                name: 'ท็อปปิ้ง',
                minSelect: 0,
                maxSelect: 2,
                options: [{ id: 9003, name: 'วิปครีม', priceDeltaSatang: 1000, available: true }],
              },
            ],
          },
          { id: 102, name: 'อเมริกาโน่', priceSatang: 5050, orderable: false, soldOut: true },
        ],
      },
      {
        id: 2,
        name: 'เบเกอรี่',
        products: [{ id: 201, name: 'ครัวซองต์', priceSatang: 5500, orderable: false, soldOut: false }],
      },
    ],
  };
}
