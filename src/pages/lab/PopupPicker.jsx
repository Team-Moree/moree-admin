import { useEffect, useRef, useState } from 'react';
import { App, Form, Select, Spin, Typography } from 'antd';
import styled from 'styled-components';
import { fetchPopup, formatPeriod, searchPopups } from './popupSource';

const SEARCH_DELAY = 300;

const Photos = styled.div`
  display: flex;
  gap: 6px;
  margin-top: 8px;
  overflow-x: auto;
`;

const PhotoButton = styled.button`
  flex: 0 0 72px;
  height: 72px;
  padding: 0;
  overflow: hidden;
  cursor: pointer;
  background: #fafafa;
  border: 2px solid ${(p) => (p.$selected ? '#222' : '#f0f0f0')};
  border-radius: 8px;

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const Description = styled.div`
  max-height: 220px;
  margin-top: 8px;
  padding: 10px 12px;
  overflow-y: auto;
  overflow-wrap: anywhere;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
`;

const Option = styled.div`
  overflow: hidden;
  text-overflow: ellipsis;
`;

export default function PopupPicker({ onSelect, onPhoto }) {
  const { message } = App.useApp();
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState('loading');
  const [popup, setPopup] = useState(null);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [opening, setOpening] = useState(false);
  const requestRef = useRef(0);

  useEffect(() => {
    let stale = false;
    setStatus('loading');
    const timer = setTimeout(async () => {
      try {
        const found = await searchPopups(search.trim());
        if (stale) return;
        setResults(found);
        setStatus('ready');
      } catch {
        if (stale) return;
        setResults([]);
        setStatus('failed');
      }
    }, search ? SEARCH_DELAY : 0);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [search]);

  const choosePhoto = (url) => {
    setPhotoUrl(url);
    onPhoto(url);
  };

  const choose = async (storeId) => {
    requestRef.current += 1;
    const request = requestRef.current;
    setOpening(true);
    try {
      const store = await fetchPopup(storeId);
      if (request !== requestRef.current) return;
      setPopup(store);
      onSelect(store);
      choosePhoto(store.images[0]?.url ?? null);
      if (!store.images.length) message.info('이 행사는 등록된 사진이 없어요. 사진은 직접 골라주세요.');
    } catch {
      if (request === requestRef.current) message.error('행사 정보를 불러오지 못했어요. 다시 골라주세요.');
    } finally {
      if (request === requestRef.current) setOpening(false);
    }
  };

  const notFound = {
    loading: <Spin size="small" />,
    ready: '찾는 행사가 없어요',
    failed: '행사 목록을 불러오지 못했어요',
  }[status];

  return (
    <Form.Item
      label="등록된 행사에서 불러오기"
      extra="고르면 사진, 부제목, 행사 정보가 채워집니다. 큰 제목은 직접 써 주세요"
    >
      <Select
        showSearch
        filterOption={false}
        value={popup ? { value: popup.storeId, label: popup.title } : undefined}
        labelInValue
        loading={opening || status === 'loading'}
        placeholder="행사 이름, 주소, ID로 검색"
        aria-label="등록된 행사 검색"
        notFoundContent={notFound}
        onSearch={setSearch}
        onChange={({ value }) => choose(value)}
        options={(status === 'ready' ? results : []).map((store) => ({
          value: store.storeId,
          label: store.title,
          period: formatPeriod(store),
          address: store.address,
        }))}
        optionRender={({ data }) => (
          <Option>
            {data.label}
            <br />
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>{data.period} · {data.address}</Typography.Text>
          </Option>
        )}
        style={{ width: '100%' }}
      />
      {popup?.images.length > 1 && (
        <Photos>
          {popup.images.map(({ url }, index) => (
            <PhotoButton
              key={url}
              type="button"
              aria-label={`행사 사진 ${index + 1}`}
              aria-pressed={url === photoUrl}
              $selected={url === photoUrl}
              onClick={() => choosePhoto(url)}
            >
              <img src={url} alt="" loading="lazy" />
            </PhotoButton>
          ))}
        </Photos>
      )}
      {popup?.description && (
        <Description>
          <Typography.Text strong>스토어 설명</Typography.Text>
          <Typography.Paragraph copyable={{ text: popup.description }} style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>
            {popup.description}
          </Typography.Paragraph>
        </Description>
      )}
    </Form.Item>
  );
}
