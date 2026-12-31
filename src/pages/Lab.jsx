import { Tabs, Typography } from 'antd';
import PopupThumbnail from './lab/PopupThumbnail';

const TABS = [
  { key: 'popup-thumbnail', label: '팝업 썸네일', children: <PopupThumbnail /> },
];

export default function Lab() {
  return (
    <div>
      <Typography.Title level={4} style={{ margin: '0 0 8px' }}>실험실</Typography.Title>
      <Tabs items={TABS} />
    </div>
  );
}
