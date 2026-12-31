import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App, Button, Checkbox, ColorPicker, Form, Grid, Input, Segmented, Slider, Typography, Upload } from 'antd';
import { DeleteOutlined, DownloadOutlined, PictureOutlined, PlusOutlined, UndoOutlined } from '@ant-design/icons';
import styled from 'styled-components';
import PopupPicker from './PopupPicker';
import { fetchPopupImage, toContent } from './popupSource';
import {
  EFFECTS, FIELDS, ORIGINAL, RATIOS, STICKERS, STICKER_MIN, TEMPLATES, frameOf, loadFonts, render, sizeOf, stickerCap,
} from './thumbnailTemplates';

const LOGO_URL = '/lab/moree-logo.png';
const INITIAL_VIEW = { zoom: 1, x: 0, y: 0 };
const INITIAL_PLACEMENT = { chipPos: [], stickerPos: null, stickerSize: null, photoView: INITIAL_VIEW };
const DEFAULT_LOOKS = Object.fromEntries(TEMPLATES.map((template) => [
  template.id,
  { templateId: template.id, color: template.defaults.color, tone: template.defaults.tone, ...INITIAL_PLACEMENT },
]));
const COVER_FIELDS = ['title', 'subtitle'];
const ALL_PANELS = ['chips', 'sticker', 'effect'];
const MAX_CHIPS = 3;
const GROUPS = ['표지', '본문'];
const INITIAL_CONTENT = {
  ...Object.fromEntries(Object.entries(FIELDS).map(([key, field]) => [key, field.value ?? ''])),
  chips: [{ id: 0, text: '', tail: true }],
  icon: 'book',
  effect: 'none',
  sticker: null,
};
const panelsOf = (template) => template.panels ?? ALL_PANELS;
const NO_STICKER = 'none';
const EFFECT_OPTIONS = EFFECTS.map(({ id, name }) => ({ value: id, label: name }));
const stickerImages = new Map();

const stickerIdOf = (content, templateId) => (
  content.sticker ?? TEMPLATES.find((template) => template.id === templateId).defaults.sticker ?? NO_STICKER
);

function loadSticker(id) {
  if (!stickerImages.has(id)) {
    const image = new Image();
    image.src = `/lab/stickers/${id}.webp`;
    stickerImages.set(id, image.decode().then(() => image).catch((error) => {
      stickerImages.delete(id);
      throw error;
    }));
  }
  return stickerImages.get(id);
}

function useSticker(id, onError) {
  const [loaded, setLoaded] = useState({ id: NO_STICKER, image: null });
  useEffect(() => {
    if (id === NO_STICKER) return undefined;
    let stale = false;
    loadSticker(id)
      .then((image) => { if (!stale) setLoaded({ id, image }); })
      .catch(() => { if (!stale) onError?.(); });
    return () => {
      stale = true;
    };
  }, [id, onError]);
  return loaded.id === id ? loaded.image : null;
}

const ICON_OPTIONS = [
  { label: '책', value: 'book' },
  { label: '말풍선', value: 'flag' },
  { label: '없음', value: 'none' },
];

const COLOR_PRESETS = [
  { label: '추천 색', colors: ['#C20D36', '#E070D8', '#000000', '#1F4FD8', '#1E8F4E', '#F26B1D'] },
];

const RATIO_OPTIONS = Object.entries(RATIOS).map(([value, { label }]) => ({ value, label }));
const DEFAULT_TEMPLATE = TEMPLATES.find(({ id }) => id === 'bottom-dark');
const ratioOptionsOf = (template) => (
  template.ratio === ORIGINAL ? [{ value: ORIGINAL, label: '원본' }, ...RATIO_OPTIONS] : RATIO_OPTIONS
);
const ratioFor = (template, current) => template.ratio ?? (current === ORIGINAL ? 'reel' : current);

const Picker = styled.div`
  display: grid;
  grid-template-columns: ${(p) => (p.$mobile ? 'repeat(3, minmax(0, 1fr))' : 'repeat(auto-fill, minmax(0, 112px))')};
  gap: 10px;
  margin-bottom: 14px;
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

const StickerGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(56px, 1fr));
  gap: 6px;
  max-height: 196px;
  overflow-y: auto;
`;

const StickerItem = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  height: 60px;
  padding: 4px;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  background: #fff;
  border: 2px solid ${(p) => (p.$selected ? '#222' : '#f0f0f0')};
  border-radius: 8px;

  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
`;

const ChipRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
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

function makeInput(ratio, content, look, photo, logo, sticker) {
  const { width, height } = sizeOf(ratio, photo);
  return {
    ...content,
    chips: content.chips.map(({ text, tail }, index) => ({ text, tail, pos: look.chipPos[index] })),
    tone: look.tone,
    width,
    height,
    photo,
    logo,
    sticker,
    photoView: look.photoView,
    color: look.color,
    stickerPos: look.stickerPos,
    stickerSize: look.stickerSize,
  };
}

const textOf = (content) => [
  ...Object.keys(FIELDS).map((key) => content[key]),
  ...content.chips.map((chip) => chip.text),
].join('');

function toCanvasPoint(event) {
  const rect = event.currentTarget.getBoundingClientRect();
  const scale = event.currentTarget.width / rect.width;
  return { x: (event.clientX - rect.left) * scale, y: (event.clientY - rect.top) * scale };
}

const contains = (box, point) => Boolean(box)
  && point.x >= box.x && point.x <= box.x + box.width
  && point.y >= box.y && point.y <= box.y + box.height;

function ThumbnailCanvas({ ratio, content, look, photo, logo, width, onLayout, onStickerError, ...props }) {
  const ref = useRef(null);
  const [readyText, setReadyText] = useState(null);
  const [fontVersion, setFontVersion] = useState(0);
  const sticker = useSticker(stickerIdOf(content, look.templateId), onStickerError);
  const input = useMemo(
    () => makeInput(ratio, content, look, photo, logo, sticker),
    [ratio, content, look, photo, logo, sticker],
  );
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
  const [content, setContent] = useState(INITIAL_CONTENT);
  const [look, setLook] = useState(DEFAULT_LOOKS[DEFAULT_TEMPLATE.id]);
  const [ratio, setRatio] = useState('reel');
  const [photo, setPhoto] = useState(null);
  const [logo, setLogo] = useState(null);
  const [saving, setSaving] = useState(false);
  const [drawnSticker, setDrawnSticker] = useState(null);
  const layoutRef = useRef(null);
  const dragRef = useRef(null);
  const decodeRef = useRef(0);
  const chipIdRef = useRef(0);
  const titleRef = useRef(null);

  const template = TEMPLATES.find((item) => item.id === look.templateId);
  const ratioOptions = ratioOptionsOf(template);
  const panels = panelsOf(template);
  const fields = template.fields ?? COVER_FIELDS;
  const hasChipText = panels.includes('chips') && content.chips.some((chip) => chip.text);
  const stickerId = stickerIdOf(content, look.templateId);
  const failSticker = useCallback(() => message.error('몰리 그림을 불러오지 못했어요. 새로고침해 주세요.'), [message]);
  const sticker = useSticker(stickerId, failSticker);
  const canSave = Boolean(logo && (photo || template.photoOptional) && (stickerId === NO_STICKER || sticker));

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
    setDrawnSticker(layout.sticker?.size ?? null);
  }, []);

  const updateContent = (patch) => setContent((prev) => ({ ...prev, ...patch }));

  const updateView = (patch) => setLook((prev) => ({ ...prev, photoView: { ...prev.photoView, ...patch } }));

  const handlePhoto = async (source, failure = '사진을 읽지 못했어요. 다른 이미지 파일을 골라주세요.') => {
    decodeRef.current += 1;
    const request = decodeRef.current;
    try {
      const bitmap = await createImageBitmap(await source, { imageOrientation: 'from-image' });
      if (request !== decodeRef.current) {
        bitmap.close();
        return;
      }
      setPhoto(bitmap);
      updateView(INITIAL_VIEW);
    } catch {
      if (request === decodeRef.current) message.error(failure);
    }
  };

  const clearPhoto = () => {
    decodeRef.current += 1;
    setPhoto(null);
    updateView(INITIAL_VIEW);
  };

  const applyPopup = (store) => {
    const filled = Object.entries(toContent(store)).map(([key, value]) => [key, value.slice(0, FIELDS[key].maxLength)]);
    updateContent(Object.fromEntries(filled));
    titleRef.current?.focus({ preventScroll: true });
  };

  const applyPopupPhoto = (url) => {
    clearPhoto();
    if (url) handlePhoto(fetchPopupImage(url), '행사 사진을 불러오지 못했어요. 사진을 직접 골라주세요.');
  };

  const handlePointerDown = (event) => {
    if (event.button !== 0 || !layoutRef.current) return;
    const start = toCanvasPoint(event);
    const { bubbles, sticker: stickerBox, slack } = layoutRef.current;
    const chipIndex = bubbles.findLastIndex((box) => contains(box, start));
    let target = 'photo';
    if (chipIndex >= 0) target = 'chip';
    else if (contains(stickerBox, start)) target = 'sticker';
    if (target === 'photo' && !photo) return;
    const box = target === 'chip' ? bubbles[chipIndex] : stickerBox;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      start,
      target,
      chipIndex,
      slack,
      from: target === 'photo' ? look.photoView : { x: box.centerX, y: box.centerY },
    };
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const point = toCanvasPoint(event);
    const dx = point.x - drag.start.x;
    const dy = point.y - drag.start.y;
    if (drag.target !== 'photo') {
      const { width } = RATIOS[ratio];
      const { safeTop, frameHeight } = frameOf(RATIOS[ratio]);
      const position = {
        x: clamp((drag.from.x + dx) / width, 0, 1),
        y: clamp((drag.from.y + dy - safeTop) / frameHeight, 0, 1),
      };
      setLook((prev) => {
        if (drag.target === 'sticker') return { ...prev, stickerPos: position };
        const chipPos = [...prev.chipPos];
        chipPos[drag.chipIndex] = position;
        return { ...prev, chipPos };
      });
      return;
    }
    updateView({ x: panAxis(drag.from.x, dx, drag.slack.x), y: panAxis(drag.from.y, dy, drag.slack.y) });
  };

  const handlePointerEnd = () => {
    dragRef.current = null;
  };

  const resetPosition = () => {
    setLook((prev) => ({ ...prev, ...INITIAL_PLACEMENT }));
  };

  const updateChip = (id, patch) => setContent((prev) => ({
    ...prev,
    chips: prev.chips.map((chip) => (chip.id === id ? { ...chip, ...patch } : chip)),
  }));

  const addChip = () => {
    chipIdRef.current += 1;
    const chip = { id: chipIdRef.current, text: '', tail: true };
    setContent((prev) => ({ ...prev, chips: [...prev.chips, chip] }));
  };

  const removeChip = (index) => {
    setContent((prev) => ({ ...prev, chips: prev.chips.filter((_, at) => at !== index) }));
    setLook((prev) => ({ ...prev, chipPos: prev.chipPos.filter((_, at) => at !== index) }));
  };

  const selectTemplate = (item) => {
    setLook(DEFAULT_LOOKS[item.id]);
    setRatio(ratioFor(item, ratio));
  };

  const save = async (ratios) => {
    setSaving(true);
    try {
      await loadFonts(textOf(content));
      const stickerImage = stickerId === NO_STICKER ? null : await loadSticker(stickerId);
      const slug = content[template.nameField ?? 'title'].trim().split('\n')[0]
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .slice(0, 40)
        .replace(/^-+|-+$/g, '');
      const canvases = ratios.map((key) => {
        const canvas = document.createElement('canvas');
        canvas.width = sizeOf(key, photo).width;
        render(canvas, look.templateId, makeInput(key, content, look, photo, logo, stickerImage));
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
      {GROUPS.map((group) => (
        <div key={group}>
          <Typography.Text type="secondary">{group}</Typography.Text>
          <Picker $mobile={screens.md === false}>
            {TEMPLATES.filter((item) => (item.group ?? GROUPS[0]) === group).map((item) => {
              const selected = item.id === look.templateId;
              return (
                <PickerItem
                  key={item.id}
                  type="button"
                  title={item.description}
                  aria-pressed={selected}
                  $selected={selected}
                  onClick={() => {
                    if (!selected) selectTemplate(item);
                  }}
                >
                  <ThumbnailCanvas
                    ratio={ratioFor(item, ratio)}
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
        </div>
      ))}

      <Workspace $narrow={isNarrow}>
        <Form layout="vertical">
          <PopupPicker onSelect={applyPopup} onPhoto={applyPopupPhoto} />
          <Form.Item label={template.photoOptional ? '사진 (선택)' : '사진'}>
            <Upload accept="image/*" showUploadList={false} beforeUpload={(file) => { handlePhoto(file); return false; }}>
              <Button icon={<PictureOutlined />}>{photo ? '사진 바꾸기' : '사진 선택'}</Button>
            </Upload>
          </Form.Item>
          {fields.map((key) => {
            const { label, rows, maxLength, placeholder, help } = FIELDS[key];
            const Field = rows ? Input.TextArea : Input;
            return (
              <Form.Item key={key} label={label} extra={help}>
                <Field
                  ref={key === 'title' ? titleRef : undefined}
                  value={content[key]}
                  onChange={(e) => updateContent({ [key]: e.target.value })}
                  maxLength={maxLength}
                  placeholder={placeholder}
                  aria-label={label}
                  {...(rows ? { autoSize: { minRows: rows, maxRows: 4 } } : {})}
                />
              </Form.Item>
            );
          })}
          {panels.includes('chips') && (
            <Form.Item label="추가 문구 (말풍선)" extra="미리보기에서 말풍선을 끌어 옮길 수 있습니다">
              {content.chips.map((chip, index) => (
                <ChipRow key={chip.id}>
                  <Input.TextArea
                    value={chip.text}
                    onChange={(e) => updateChip(chip.id, { text: e.target.value })}
                    maxLength={80}
                    autoSize={{ minRows: 1, maxRows: 4 }}
                    placeholder={index ? '말풍선을 하나 더' : '내 청춘이 여기있어ㅠㅠ'}
                    aria-label={`말풍선 ${index + 1}`}
                  />
                  {template.tailToggle && (
                    <Checkbox
                      checked={chip.tail}
                      onChange={(e) => updateChip(chip.id, { tail: e.target.checked })}
                      aria-label={`말풍선 ${index + 1} 꼬리`}
                      style={{ whiteSpace: 'nowrap' }}
                    >
                      꼬리
                    </Checkbox>
                  )}
                  {index > 0 && (
                    <Button icon={<DeleteOutlined />} aria-label={`말풍선 ${index + 1} 삭제`} onClick={() => removeChip(index)} />
                  )}
                </ChipRow>
              ))}
              {content.chips.length < MAX_CHIPS && (
                <Button type="dashed" icon={<PlusOutlined />} onClick={addChip}>말풍선 추가</Button>
              )}
            </Form.Item>
          )}
          {template.tones && ratio !== ORIGINAL && (
            <Form.Item label={template.tones.label}>
              <Segmented
                options={template.tones.options}
                value={look.tone}
                onChange={(tone) => setLook((prev) => ({ ...prev, tone }))}
              />
            </Form.Item>
          )}
          {template.controls.includes('icon') && (
            <Form.Item label="아이콘">
              <Segmented options={ICON_OPTIONS} value={content.icon} onChange={(icon) => updateContent({ icon })} />
            </Form.Item>
          )}
          {panels.includes('sticker') && (
          <Form.Item label="몰리 스티커" extra={drawnSticker === null ? undefined : '미리보기에서 몰리를 끌어 옮길 수 있습니다'}>
            <StickerGrid>
              {[{ id: NO_STICKER, name: '없음' }, ...STICKERS].map(({ id, name }) => (
                <StickerItem
                  key={id}
                  type="button"
                  title={name}
                  aria-label={`몰리 스티커 ${name}`}
                  aria-pressed={id === stickerId}
                  $selected={id === stickerId}
                  onClick={() => updateContent({ sticker: id })}
                >
                  {id === NO_STICKER ? name : <img src={`/lab/mollies/${id}.webp`} alt="" loading="lazy" />}
                </StickerItem>
              ))}
            </StickerGrid>
            {sticker && drawnSticker !== null && (
              <Row>
                <Typography.Text type="secondary">크기</Typography.Text>
                <Slider
                  min={STICKER_MIN}
                  max={stickerCap(sticker)}
                  value={Math.round(Math.min(look.stickerSize ?? drawnSticker ?? STICKER_MIN, stickerCap(sticker)))}
                  onChange={(stickerSize) => setLook((prev) => ({ ...prev, stickerSize }))}
                  tooltip={{ formatter: (value) => `${value}px` }}
                  style={{ flex: 1, minWidth: 120 }}
                />
              </Row>
            )}
          </Form.Item>
          )}
          {panels.includes('effect') && (
            <Form.Item label="만화 효과">
              <Segmented options={EFFECT_OPTIONS} value={content.effect} onChange={(effect) => updateContent({ effect })} />
            </Form.Item>
          )}
          {template.controls.includes('color') && ratio !== ORIGINAL && (
            <Form.Item label="배경 색">
              <ColorPicker
                value={look.color}
                presets={template.presets ?? COLOR_PRESETS}
                disabledAlpha
                showText
                onChange={(color) => setLook((prev) => ({ ...prev, color: color.toHexString() }))}
              />
            </Form.Item>
          )}
        </Form>

        <Preview $narrow={isNarrow}>
          <Segmented options={ratioOptions} value={ratio} onChange={setRatio} />
          <ThumbnailCanvas
            ratio={ratio}
            content={content}
            look={look}
            photo={photo}
            logo={logo}
            width={sizeOf(ratio, photo).width}
            onLayout={keepLayout}
            aria-label={`${template.name} 미리보기`}
            style={{ touchAction: photo || hasChipText || drawnSticker !== null ? 'none' : 'auto', cursor: photo ? 'grab' : 'default' }}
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
            <Button disabled={!canSave || saving} onClick={() => save(ratioOptions.map(({ value }) => value))}>
              모든 비율 저장
            </Button>
          </Row>
        </Preview>
      </Workspace>
    </>
  );
}
