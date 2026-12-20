import { Recipe } from '../types/recipe';

const SEED_TIMESTAMP = '2026-12-20T09:00:00.000Z';

export const SEED_RECIPES: Recipe[] = [
  {
    id: 'seed-classic-lemon-honey-dressing',
    title: '클래식 레몬 꿀 올리브오일 드레싱',
    category: '드레싱',
    cookTime: '5분',
    servings: '2~3인분 (루꼴라 두 줌 기준)',
    ingredients: [
      '엑스트라 버진 올리브오일 3큰술',
      '레몬즙 1.5큰술',
      '꿀 1작은술',
      '소금 2꼬집',
      '통후추 간 것 약간',
    ],
    steps: [
      '작은 볼에 레몬즙, 꿀, 소금을 넣고 소금이 녹을 때까지 먼저 섞는다.',
      '올리브오일을 조금씩 부어가며 거품기나 포크로 걸쭉하게 유화시킨다.',
      '먹기 직전에 뿌리고 통후추를 갈아 올린다.',
    ],
    memo: '루꼴라는 드레싱을 미리 뿌리면 금방 숨이 죽으므로 먹기 직전 볼 가장자리로 둘러 가볍게 버무린다.',
    isFavorite: true,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-wholegrain-balsamic-vinaigrette',
    title: '홀그레인 발사믹 비네그레트',
    category: '드레싱',
    cookTime: '5분',
    servings: '2~3인분',
    ingredients: [
      '올리브오일 3큰술',
      '발사믹 식초 1.5큰술',
      '홀그레인 머스타드 1작은술',
      '꿀 1작은술',
      '다진 마늘 1/3작은술',
      '소금 약간',
      '후추 약간',
    ],
    steps: [
      '올리브오일을 제외한 모든 재료를 먼저 고루 섞는다.',
      '올리브오일을 넣고 잘 흔들거나 저어 유화시킨다.',
    ],
    memo: '',
    isFavorite: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-prosciutto-arugula-salad',
    title: '프로슈토 루꼴라 샐러드',
    category: '샐러드',
    cookTime: '10분',
    servings: '2인분',
    ingredients: [
      '루꼴라 2줌',
      '프로슈토 슬라이스 1팩(85g)',
      '부라타 치즈 1개',
      '방울토마토 6개',
      '클래식 레몬 꿀 올리브오일 드레싱 적당량',
      '통후추 약간',
    ],
    steps: [
      '프로슈토는 먹기 15~20분 전에 냉장고에서 꺼내 실온에 둔다.',
      '접시에 물기를 뺀 루꼴라를 깔고 반으로 자른 방울토마토, 프로슈토, 부라타 치즈를 올린다.',
      '먹기 직전 드레싱을 둘러 뿌리고 통후추를 갈아 마무리한다.',
    ],
    memo: '프로슈토가 짭짤하므로 드레싱의 소금 간은 평소보다 줄여서 넣는다.',
    isFavorite: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
];
