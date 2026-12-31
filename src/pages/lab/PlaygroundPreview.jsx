import { Button, Flex, Typography } from 'antd';
import { ExpandOutlined } from '@ant-design/icons';
import styled from 'styled-components';

const Phone = styled.iframe`
  display: block;
  width: 100%;
  max-width: 390px;
  height: min(780px, calc(100dvh - 120px));
  min-height: 560px;
  background: #17131f;
  border: 8px solid #222;
  border-radius: 32px;
`;

export default function PlaygroundPreview() {
  return (
    <div>
      <Flex align="center" gap={12} wrap style={{ marginBottom: 16 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>놀이터</Typography.Title>
        <Button icon={<ExpandOutlined />} href="/playground" target="_blank">전체 화면으로 열기</Button>
      </Flex>
      <Phone src="/playground" title="모리 놀이터" allow="vibrate" />
    </div>
  );
}
