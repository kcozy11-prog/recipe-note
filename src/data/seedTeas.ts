import type { TeaNote } from '../types/tea';

const SEED_TEA_TIMESTAMP = '2026-12-20T10:45:00.000Z';

export const SEED_TEAS: TeaNote[] = [
  {
    id: 'seed-lisan-oolong',
    name: '리산오룡 (梨山)',
    teaType: '청차(우롱)',
    origin: '대만 리산 (해발 2,000~2,600m)',
    harvest: '대만 고산 프리미엄 우롱',
    vendor: '',
    weight: '50g',
    isFavorite: true,
    repurchase: '',
    photoId: './images/seed-lisan-oolong.jpg',
    presets: [
      {
        id: 'preset-lisan-gaiwan',
        name: '개완 / 다관',
        leafGrams: '5~6g',
        waterMl: '110ml',
        tempC: '95~98℃',
        rinseSeconds: 5,
        steepSeconds: [45, 40, 50, 65, 80, 95],
        note: '구형 찻잎이라 1포에서 잎을 풀고 2~3포에서 꽃향과 단맛이 가장 풍성해집니다.',
      },
      {
        id: 'preset-lisan-mug',
        name: '머그 / 티팟',
        leafGrams: '3~4g',
        waterMl: '300ml',
        tempC: '95℃',
        rinseSeconds: 0,
        steepSeconds: [150, 120, 180],
        note: '편하게 마실 때 인퓨저나 티팟으로 3포까지 깔끔하게 우릴 수 있습니다.',
      },
    ],
    notes:
      '해발 2,000~2,600m 고산지대에서 자란 대만 청차입니다. 5g을 생수 500ml에 넣어 냉장 8~10시간 냉침해도 꽃향과 깔끔한 단맛이 좋습니다.',
    tastingLogs: [],
    createdAt: SEED_TEA_TIMESTAMP,
    updatedAt: SEED_TEA_TIMESTAMP,
  },
];
