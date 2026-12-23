import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App, Select, Table, Tag } from 'antd';
import styled from 'styled-components';
import client from '../api/client';
import { parsePagedResponse } from '../utils/pagedList';
import { compareProcessStatus } from './storeReportsUtils';

const PAGE_SIZE = 50;
const ALL_FILTER = 'ALL';
const EMPTY_LIST = { endpoint: null, results: [], total: 0 };

const PROCESSED_FILTER_OPTIONS = [
  { value: ALL_FILTER, label: '전체 상태' },
  { value: 'UNPROCESSED', label: '처리 필요' },
  { value: 'PROCESSED', label: '처리 완료' },
];

const PROCESSED_PARAMS = { UNPROCESSED: false, PROCESSED: true };

const StyledTable = styled(Table)`
  .ant-table-thead > tr > th {
    white-space: nowrap;
    word-break: keep-all;
  }

  .unprocessed-row > td {
    background: #fff8e8 !important;
  }

  .unprocessed-row:hover > td {
    background: #fff1cc !important;
  }

  .unprocessed-row > td:first-child {
    box-shadow: inset 4px 0 0 #faad14;
  }
`;

const sortUnprocessedFirst = (items) => [...items].sort(compareProcessStatus);

// shortcut: sorts only the rows loaded so far, move to server-side sorting when reports regularly exceed PAGE_SIZE
export function useReportList({ endpoint, errorMessage, sortItems = sortUnprocessedFirst }) {
  const { notification } = App.useApp();
  const [list, setList] = useState(EMPTY_LIST);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState(ALL_FILTER);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const lastRequest = useRef(0);

  // Rows of the previous tab must not show under the new one.
  const { results, total } = list.endpoint === endpoint ? list : EMPTY_LIST;
  const data = useMemo(() => sortItems(results), [results, sortItems]);

  const fetchData = useCallback(async (size = PAGE_SIZE) => {
    lastRequest.current += 1;
    const request = lastRequest.current;
    setLoading(true);
    setError(null);
    try {
      const res = await client.get(endpoint, {
        params: { isProcessed: PROCESSED_PARAMS[filter], page: 1, size },
      });
      if (request === lastRequest.current) setList({ endpoint, ...parsePagedResponse(res) });
    } catch (err) {
      if (request !== lastRequest.current) return;
      const msg = err.response?.data?.message || err.message || errorMessage;
      setError(msg);
      notification.error({ message: '조회 실패', description: msg });
    } finally {
      if (request === lastRequest.current) setLoading(false);
    }
  }, [endpoint, errorMessage, filter, notification]);

  useEffect(() => {
    setPage(1);
    fetchData();
  }, [fetchData]);

  // Refetch through the current page; otherwise pages past PAGE_SIZE come back empty.
  const reload = () => fetchData(Math.max(PAGE_SIZE, page * pageSize));

  const handlePageChange = async (nextPage, nextPageSize) => {
    const needed = nextPage * nextPageSize;
    if (results.length < needed && results.length < total) await fetchData(needed);
    setPage(nextPage);
    setPageSize(nextPageSize);
  };

  return {
    data,
    error,
    reload,
    filterProps: { value: filter, onChange: setFilter },
    tableProps: {
      dataSource: data,
      loading,
      pagination: {
        current: page,
        pageSize,
        total,
        showSizeChanger: true,
        showTotal: (count) => `총 ${count}건`,
        onChange: handlePageChange,
      },
    },
  };
}

export function ReportFilter(props) {
  return <Select options={PROCESSED_FILTER_OPTIONS} style={{ width: 140 }} {...props} />;
}

export function ReportTable(props) {
  return (
    <StyledTable
      rowKey="id"
      scroll={{ x: 900 }}
      size="middle"
      rowClassName={(record) => (record.isProcessed ? '' : 'unprocessed-row')}
      {...props}
    />
  );
}

export function ProcessStatusTag({ isProcessed }) {
  return isProcessed === true
    ? <Tag color="green">처리 완료</Tag>
    : <Tag color="orange">처리 필요</Tag>;
}
