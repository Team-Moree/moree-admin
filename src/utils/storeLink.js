// 서버 StoreLinkType 과 일치해야 함
export const LINK_TYPE_OPTIONS = [
  { value: 'HOMEPAGE', label: '홈페이지' },
  { value: 'PRE_RESERVATION', label: '사전예약' },
  { value: 'INSTAGRAM', label: '인스타그램' },
  { value: 'X', label: 'X' },
  { value: 'COMMUNITY', label: '커뮤니티' },
  { value: 'OPEN_CHAT', label: '오픈채팅' },
];
const labelOf = (type) => LINK_TYPE_OPTIONS.find((option) => option.value === type)?.label;

export const toLinkFormValue = ({ type, title, link }) => ({
  type,
  title: title === labelOf(type) ? '' : title,
  link,
});

export const toLinkRequest = ({ type, title, link }) => ({
  type,
  title: title?.trim(),
  link: link?.trim(),
});
