import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App, Button, ColorPicker, Form, Grid, Input, Segmented, Slider, Typography, Upload } from 'antd';
import { DownloadOutlined, PictureOutlined, UndoOutlined } from '@ant-design/icons';
import styled from 'styled-components';
import { RATIOS, SAFE_HEIGHT, TEMPLATES, loadFonts, render } from './thumbnailTemplates';

const LOGO_URL = '/lab/moree-logo.png';
const INITIAL_VIEW = { zoom: 1, x: 0, y: 0 };
const DEFAULT_LOOKS = Object.fromEntries(TEMPLATES.map((template) => [
  template.id,
  { templateId: template.id, color: template.defaults.color, extraPos: template.defaults.extraPos, photoView: INITIAL_VIEW },
]));

const ICON_OPTIONS = [
  { label: '책', value: 'book' },
  { label: '말풍선', value: 'flag' },
  { label: '없음', value: 'none' },
];

const COLOR_PRESETS = [
  { label: '추천 색', colors: ['#C20D36', '#E070D8', '#000000', '#1F4FD8', '#1E8F4E', '#F26B1D'] },
];

const RATIO_OPTIONS = Object.entries(RATIOS).map(([value, { label }]) => ({ value, label }));

const Picker = styled.div`
  display: grid;
  grid-template-columns: ${(p) => (p.$mobile ? 'repeat(3, minmax(0, 1fr))' : 'repeat(5, minmax(0, 128px))')};
  gap: 10px;
  margin-bottom: 20px;
`;

const PickerItem = styled.button`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  padding: 4px;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  background: #fff;
  border: 2px solid ${(p) => (p.$selected ? '#222' : '#f0f0f0')};
  border-radius: 8px;

  canvas {
    display: block;
    width: 100%;
    border-radius: 4px;
  }
`;

const Workspace = styled.div`
  display: grid;
  grid-template-columns: ${(p) => (p.$narrow ? 'minmax(0, 1fr)' : 'minmax(0, 1fr) minmax(0, 380px)')};
  gap: 24px;
  align-items: start;
`;

const Preview = styled.div`
  order: ${(p) => (p.$narrow ? -1 : 0)};
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  min-width: 0;

  canvas {
    display: block;
    width: 100%;
    max-width: ${(p) => (p.$narrow ? '300px' : '380px')};
    border: 1px solid #f0f0f0;
    user-select: none;
  }
`;

const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
`;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const panAxis = (from, delta, slack) => (slack > 0.5 ? clamp(from + delta / slack, -1, 1) : from);

function makeInput(ratio, content, look, photo, logo) {
  const { width, height } = RATIOS[ratio];
  return {
    ...content,
    width,
    height,
    safeTop: (height - SAFE_HEIGHT) / 2,
    photo,
    logo,
    photoView: look.photoView,
    color: look.color,
    extraPos: look.extraPos,
  };
}

const textOf = ({ title, subtitle, extra }) => `${title}${subtitle}${extra}`;

function toCanvasPoint(event) {
  const rect = event.currentTarget.getBoundingClientRect();
  const scale = event.currentTarget.width / rect.width;
  return { x: (event.clientX - rect.left) * scale, y: (event.clientY - rect.top) * scale };
}

function ThumbnailCanvas({ ratio, content, look, photo, logo, width, onLayout, ...props }) {
  const ref = useRef(null);
  const [readyText, setReadyText] = useState(null);
  const [fontVersion, setFontVersion] = useState(0);
  const input = useMemo(() => makeInput(ratio, content, look, photo, logo), [ratio, content, look, photo, logo]);
  const text = textOf(content);

  useEffect(() => {
    let stale = false;
    loadFonts(text).then(() => {
      if (!stale) setReadyText(text);
    });
    return () => {
      stale = true;
    };
  }, [text]);

  useEffect(() => {
    const redraw = () => setFontVersion((version) => version + 1);
    document.fonts.addEventListener('loadingdone', redraw);
    return () => document.fonts.removeEventListener('loadingdone', redraw);
  }, []);

  useEffect(() => {
    if (readyText !== text) return;
    const layout = render(ref.current, look.templateId, input);
    onLayout?.(layout);
  }, [readyText, text, look.templateId, input, fontVersion, onLayout]);

  return <canvas ref={ref} width={width} height={(width * input.height) / input.width} {...props} />;
}

export default function PopupThumbnail() {
  const { message } = App.useApp();
  const screens = Grid.useBreakpoint();
  const isNarrow = screens.lg === false;
  const [content, setContent] = useState({ title: '', subtitle: '', extra: '', icon: 'book' });
  const [look, setLook] = useState(DEFAULT_LOOKS[TEMPLATES[0].id]);
  const [ratio, setRatio] = useState('reel');
  const [photo, setPhoto] = useState(null);
  const [logo, setLogo] = useState(null);
  const [saving, setSaving] = useState(false);
  const layoutRef = useRef(null);
  const dragRef = useRef(null);
  const decodeRef = useRef(0);

  const template = TEMPLATES.find((item) => item.id === look.templateId);
  const canSave = Boolean(photo && logo);

  useEffect(() => {
    const image = new Image();
    image.onload = () => setLogo(image);
    image.onerror = () => message.error('로고를 불러오지 못했어요. 새로고침해 주세요.');
    image.src = LOGO_URL;
    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, [message]);

  useEffect(() => () => photo?.close(), [photo]);

  const keepLayout = useCallback((layout) => {
    layoutRef.current = layout;
  }, []);

  const updateContent = (patch) => setContent((prev) => ({ ...prev, ...patch }));

  const updateView = (patch) => setLook((prev) => ({ ...prev, photoView: { ...prev.photoView, ...patch } }));

  const handlePhoto = async (file) => {
    decodeRef.current += 1;
    const request = decodeRef.current;
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      if (request !== decodeRef.current) {
        bitmap.close();
        return;
      }
      setPhoto(bitmap);
      updateView(INITIAL_VIEW);
    } catch {
      message.error('사진을 읽지 못했어요. 다른 이미지 파일을 골라주세요.');
    }
  };

  const handlePointerDown = (event) => {
    if (event.button !== 0 || !layoutRef.current) return;
    const start = toCanvasPoint(event);
    const { bubble, slack } = layoutRef.current;
    const onBubble = Boolean(bubble)
      && start.x >= bubble.x && start.x <= bubble.x + bubble.width
      && start.y >= bubble.y && start.y <= bubble.y + bubble.height;
    if (!onBubble && !photo) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      start,
      onBubble,
      slack,
      from: onBubble ? { x: bubble.centerX, y: bubble.centerY } : look.photoView,
    };
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const point = toCanvasPoint(event);
    const dx = point.x - drag.start.x;
    const dy = point.y - drag.start.y;
    if (drag.onBubble) {
      const { width, height } = RATIOS[ratio];
      const safeTop = (height - SAFE_HEIGHT) / 2;
      const extraPos = {
        x: clamp((drag.from.x + dx) / width, 0, 1),
        y: clamp((drag.from.y + dy - safeTop) / SAFE_HEIGHT, 0, 1),
      };
      setLook((prev) => ({ ...prev, extraPos }));
      return;
    }
    updateView({ x: panAxis(drag.from.x, dx, drag.slack.x), y: panAxis(drag.from.y, dy, drag.slack.y) });
  };

  const handlePointerEnd = () => {
    dragRef.current = null;
  };

  const resetPosition = () => {
    setLook((prev) => ({ ...prev, photoView: INITIAL_VIEW, extraPos: template.defaults.extraPos }));
  };

  const save = async (ratios) => {
    setSaving(true);
    try {
      await loadFonts(textOf(content));
      const slug = content.title.trim().split('\n')[0]
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .slice(0, 40)
        .replace(/^-+|-+$/g, '');
      const canvases = ratios.map((key) => {
        const canvas = document.createElement('canvas');
        canvas.width = RATIOS[key].width;
        render(canvas, look.templateId, makeInput(key, content, look, photo, logo));
        return [key, canvas];
      });
      for (const [key, canvas] of canvases) {
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (!blob) throw new Error('toBlob');
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${['moree', look.templateId, key, slug].filter(Boolean).join('-')}.png`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      }
    } catch {
      message.error('PNG 저장에 실패했어요. 다시 시도해 주세요.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Typography.Title level={4} style={{ margin: '0 0 16px' }}>팝업 썸네일</Typography.Title>
      <Picker $mobile={screens.md === false}>
        {TEMPLATES.map((item) => {
          const selected = item.id === look.templateId;
          return (
            <PickerItem
              key={item.id}
              type="button"
              title={item.description}
              aria-pressed={selected}
              $selected={selected}
              onClick={() => {
                if (!selected) setLook(DEFAULT_LOOKS[item.id]);
              }}
            >
              <ThumbnailCanvas
                ratio={ratio}
                content={content}
                look={selected ? look : DEFAULT_LOOKS[item.id]}
                photo={photo}
                logo={logo}
                width={256}
              />
              {item.name}
            </PickerItem>
          );
        })}
      </Picker>

      <Workspace $narrow={isNarrow}>
        <Form layout="vertical">
          <Form.Item label="사진">
            <Upload accept="image/*" showUploadList={false} beforeUpload={(file) => { handlePhoto(file); return false; }}>
              <Button icon={<PictureOutlined />}>{photo ? '사진 바꾸기' : '사진 선택'}</Button>
            </Upload>
          </Form.Item>
          <Form.Item label="제목" extra="줄바꿈은 그대로 반영됩니다">
            <Input.TextArea
              value={content.title}
              onChange={(e) => updateContent({ title: e.target.value })}
              maxLength={100}
              showCount
              autoSize={{ minRows: 2, maxRows: 4 }}
              placeholder={'팝업 가고 싶다. 글자만\n봐도 그런 생각이 들어.'}
            />
          </Form.Item>
          <Form.Item label="부제목">
            <Input
              value={content.subtitle}
              onChange={(e) => updateContent({ subtitle: e.target.value })}
              maxLength={60}
              placeholder="12월 <푸른상자> 팝업 스토어"
            />
          </Form.Item>
          <Form.Item label="추가 문구 (말풍선)" extra="미리보기에서 말풍선을 끌어 옮길 수 있습니다">
            <Input.TextArea
              value={content.extra}
              onChange={(e) => updateContent({ extra: e.target.value })}
              maxLength={80}
              autoSize={{ minRows: 1, maxRows: 4 }}
              placeholder="내 청춘이 여기있어ㅠㅠ"
            />
          </Form.Item>
          {template.controls.includes('icon') && (
            <Form.Item label="아이콘">
              <Segmented options={ICON_OPTIONS} value={content.icon} onChange={(icon) => updateContent({ icon })} />
            </Form.Item>
          )}
          {template.controls.includes('color') && (
            <Form.Item label="배경 색">
              <ColorPicker
                value={look.color}
                presets={COLOR_PRESETS}
                disabledAlpha
                showText
                onChange={(color) => setLook((prev) => ({ ...prev, color: color.toHexString() }))}
              />
            </Form.Item>
          )}
        </Form>

        <Preview $narrow={isNarrow}>
          <Segmented options={RATIO_OPTIONS} value={ratio} onChange={setRatio} />
          <ThumbnailCanvas
            ratio={ratio}
            content={content}
            look={look}
            photo={photo}
            logo={logo}
            width={RATIOS[ratio].width}
            onLayout={keepLayout}
            aria-label={`${template.name} 미리보기`}
            style={{ touchAction: photo || content.extra ? 'none' : 'auto', cursor: photo ? 'grab' : 'default' }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
          />
          <Row>
            <Typography.Text type="secondary">확대</Typography.Text>
            <Slider
              min={1}
              max={3}
              step={0.01}
              value={look.photoView.zoom}
              onChange={(zoom) => updateView({ zoom })}
              disabled={!photo}
              tooltip={{ formatter: (value) => `${value.toFixed(2)}배` }}
              style={{ flex: 1, minWidth: 120 }}
            />
            <Button icon={<UndoOutlined />} onClick={resetPosition}>위치 초기화</Button>
          </Row>
          <Row>
            <Button type="primary" icon={<DownloadOutlined />} disabled={!canSave} loading={saving} onClick={() => save([ratio])}>
              PNG 저장
            </Button>
            <Button disabled={!canSave || saving} onClick={() => save(Object.keys(RATIOS))}>
              두 비율 모두 저장
            </Button>
          </Row>
        </Preview>
      </Workspace>
    </>
  );
}
