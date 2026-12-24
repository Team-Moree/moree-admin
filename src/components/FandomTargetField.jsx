import { useEffect, useRef, useState } from 'react';
import { Form, Select, Space, Spin, Tag, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import client from '../api/client';
import { extractSearchWords, pickTitleMatches, toFandomTargetOption } from '../utils/fandomTarget';

const PAGE_SIZE = 30;
const SEARCH_DELAY_MS = 300;
const SUGGEST_DELAY_MS = 500;

const fetchTargets = async (keyword) => {
  const res = await client.get('/admin/fandom-target', {
    params: { next: '', size: PAGE_SIZE, status: 'APPROVED', search: keyword || undefined },
  });
  return res.data?.results || [];
};

const fetchTargetsByWord = async (word) => {
  const targets = await fetchTargets(word);
  return targets.length || word.length < 3 ? targets : fetchTargets(word.slice(0, 2));
};

const FandomTargetSelect = ({ value, onChange, id }) => {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const timerRef = useRef(null);
  const requestRef = useRef(0);

  useEffect(() => () => {
    clearTimeout(timerRef.current);
    requestRef.current += 1;
  }, []);

  const search = async (keyword) => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    setLoading(true);
    setFailed(false);
    let targets = [];
    let error = false;
    try {
      targets = await fetchTargets(keyword);
    } catch {
      error = true;
    }
    if (requestRef.current !== requestId) return;
    setOptions(targets.map(toFandomTargetOption));
    setFailed(error);
    setLoading(false);
  };

  const handleSearch = (keyword) => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => search(keyword.trim()), SEARCH_DELAY_MS);
  };

  return (
    <Select
      id={id}
      mode="multiple"
      labelInValue
      showSearch
      filterOption={false}
      placeholder="작품이나 캐릭터 이름으로 검색"
      value={value}
      onChange={onChange}
      onSearch={handleSearch}
      onOpenChange={(open) => open && search('')}
      options={options}
      notFoundContent={loading
        ? <Spin size="small" />
        : (failed ? '덕질 대상을 불러오지 못했어요. 다시 검색해주세요.' : '검색 결과가 없어요.')}
    />
  );
};

const useTitleSuggestions = (title) => {
  const [suggestions, setSuggestions] = useState([]);
  const cacheRef = useRef(new Map());

  useEffect(() => {
    const words = extractSearchWords(title);
    if (!words.length) {
      setSuggestions([]);
      return undefined;
    }

    let active = true;
    const timer = setTimeout(async () => {
      const cache = cacheRef.current;
      const results = await Promise.allSettled(words.map(async (word) => {
        if (!cache.has(word)) cache.set(word, await fetchTargetsByWord(word));
        return cache.get(word);
      }));
      if (!active) return;
      setSuggestions(pickTitleMatches(title, results.flatMap((result) => result.value || [])));
    }, SUGGEST_DELAY_MS);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [title]);

  return suggestions;
};

const PopupFandomTargetField = () => {
  const form = Form.useFormInstance();
  const title = Form.useWatch('title', form);
  const selected = Form.useWatch('fandomTargets', form) || [];
  const selectedIds = new Set(selected.map((target) => target.value));
  const suggestions = useTitleSuggestions(title).filter((target) => !selectedIds.has(target.fandomTargetId));

  return (
    <Form.Item label="덕질 대상" extra="작품을 기본으로 고르고, 특정 캐릭터가 주인공인 팝업이면 캐릭터도 골라주세요.">
      <Form.Item name="fandomTargets" noStyle>
        <FandomTargetSelect />
      </Form.Item>
      {suggestions.length > 0 && (
        <Space size={[4, 4]} wrap style={{ marginTop: 8 }}>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>제목으로 찾은 추천</Typography.Text>
          {suggestions.map(toFandomTargetOption).map((option) => (
            <Tag
              key={option.value}
              icon={<PlusOutlined />}
              role="button"
              tabIndex={0}
              style={{ cursor: 'pointer', marginInlineEnd: 0 }}
              onClick={() => form.setFieldValue('fandomTargets', [...selected, option])}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                form.setFieldValue('fandomTargets', [...selected, option]);
              }}
            >
              {option.label}
            </Tag>
          ))}
        </Space>
      )}
    </Form.Item>
  );
};

export default function FandomTargetField() {
  const form = Form.useFormInstance();
  const operationType = Form.useWatch('operationType', form);
  return operationType === 'LIMITED' ? <PopupFandomTargetField /> : null;
}
