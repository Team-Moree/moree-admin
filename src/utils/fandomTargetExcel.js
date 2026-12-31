import client from '../api/client';

const PAGE_SIZE = 1000;
const TYPE_LABEL = { WORK: '작품', CHARACTER: '캐릭터' };
const STATUS_LABEL = { APPROVED: '승인', PENDING: '대기', REJECTED: '거절' };
const HEADERS = ['ID', '유형', '이름', '작품', '카테고리', '상태'];
const COLUMNS = [{ width: 8 }, { width: 9 }, { width: 36 }, { width: 36 }, { width: 24 }, { width: 8 }];

async function fetchAllTargets() {
  const targets = [];
  let next = '';
  do {
    const res = await client.get('/admin/fandom-target', { params: { next, size: PAGE_SIZE } });
    targets.push(...res.data.results);
    next = res.data.next;
  } while (next);
  return targets;
}

const textCell = (value) => (value ? { value, type: String } : null);

const toRow = (target) => [
  { value: target.fandomTargetId, type: Number },
  textCell(TYPE_LABEL[target.type] || target.type),
  textCell(target.name),
  textCell(target.source),
  textCell(target.fandomCategories?.map((c) => c.displayName).join(', ')),
  textCell(STATUS_LABEL[target.status] || target.status),
];

const toSheet = (sheet, targets) => ({
  sheet,
  columns: COLUMNS,
  stickyRowsCount: 1,
  data: [
    HEADERS.map((value) => ({ value, type: String, fontWeight: 'bold' })),
    ...targets.map(toRow),
  ],
});

const today = () => new Date().toLocaleDateString('sv-SE').replaceAll('-', '');

export async function downloadFandomTargetExcel() {
  const [targets, { default: writeExcelFile }] = await Promise.all([
    fetchAllTargets(),
    import('write-excel-file/browser'),
  ]);
  const approved = targets.filter((t) => t.status === 'APPROVED');
  const others = targets.filter((t) => t.status !== 'APPROVED');
  await writeExcelFile([
    toSheet('승인', approved),
    toSheet('대기·거절', others),
  ]).toFile(`fandom_targets_${today()}.xlsx`);
  return { approved: approved.length, others: others.length };
}
