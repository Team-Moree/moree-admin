import dayjs from 'dayjs';
import client from '../../api/client';

const UNDECIDED = '9999-12-31';
const PAGE_SIZE = 30;

const IMAGE_PROXIES = {
  'moree-dev-uploads.s3.ap-northeast-2.amazonaws.com': '/store-images-beta',
  'moree-release-uploads.s3.ap-northeast-2.amazonaws.com': '/store-images',
};

const EVENT_KINDS = [
  [/생일\s*카페/, '생일카페'],
  [/콜라보\s*카페|콜라보레이션\s*카페/, '콜라보 카페'],
  [/온리전/, '동인 온리전'],
  [/쿠지/, '이치방쿠지'],
  [/전시|원화전|특별전/, '전시'],
  [/팝업/, '팝업 스토어'],
  [/카페/, '카페'],
];

const formatDate = (date) => (date === UNDECIDED ? '미정' : dayjs(date).format('YYYY.MM.DD'));

export function formatPeriod({ startDate, finishDate }) {
  if (!startDate && !finishDate) return '상시 운영';
  if (startDate === UNDECIDED) return '기간 미정';
  if (startDate === finishDate) return formatDate(startDate);
  return `${startDate ? formatDate(startDate) : ''} ~ ${finishDate ? formatDate(finishDate) : ''}`.trim();
}

function monthLabel({ startDate, finishDate }, today) {
  if (!startDate || startDate === UNDECIDED) return '';
  const ended = finishDate && dayjs(finishDate).isBefore(today, 'day');
  const month = ended || dayjs(startDate).isAfter(today) ? dayjs(startDate) : today;
  return `${month.month() + 1}월 `;
}

const CJK_REGION = /^[^\s市都府県]{1,4}[市都府県]([^\s市区]{1,4}[市区])?/;

const regionOf = (address) => address.match(CJK_REGION)?.[0] ?? address
  .replace(/^대한민국\s*/, '')
  .split(/\s+/)
  .slice(0, 2)
  .join(' ')
  .replace(/특별자치도|특별자치시|특별시|광역시/, '');

const kindOf = ({ title, keywords }) => [title, keywords.join(' ')]
  .map((text) => EVENT_KINDS.find(([pattern]) => pattern.test(text))?.[1])
  .find(Boolean) ?? '';

export const toContent = (store, today = dayjs()) => ({
  subtitle: `${monthLabel(store, today)}${store.title}`,
  eventRegion: regionOf(store.address),
  eventKind: kindOf(store),
  eventName: store.title,
  period: formatPeriod(store),
  place: [store.address, store.addressDetail].filter(Boolean).join(', '),
});

export async function searchPopups(search) {
  const params = { page: 1, size: PAGE_SIZE, status: 'APPROVED', search };
  if (!search) Object.assign(params, { country: 'KR', periodStart: dayjs().format('YYYY-MM-DD') });
  const { data } = await client.get('/admin/store/list', { params });
  return data.results;
}

export async function fetchPopup(storeId) {
  const { data } = await client.get(`/admin/store/${storeId}`);
  return { ...data, images: data.images ?? (data.imageUrls ?? []).map((url) => ({ url })) };
}

export async function fetchPopupImage(imageUrl) {
  const { host, pathname } = new URL(imageUrl);
  const proxy = IMAGE_PROXIES[host];
  const response = await fetch(proxy ? `${proxy}${pathname}` : imageUrl);
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw new Error('image');
  return response.blob();
}
