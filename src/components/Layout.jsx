import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Layout as AntLayout, Menu, Button, Drawer, Grid, theme } from 'antd';
import {
  DashboardOutlined,
  LineChartOutlined,
  RiseOutlined,
  FundOutlined,
  TagsOutlined,
  AimOutlined,
  ShopOutlined,
  WarningOutlined,
  CommentOutlined,
  UserOutlined,
  LogoutOutlined,
  SmileOutlined,
  BookOutlined,
  BellOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  MobileOutlined,
  EnvironmentOutlined,
  ExperimentOutlined,
} from '@ant-design/icons';
import styled from 'styled-components';
import EnvBadge from './EnvBadge';
import { ENV_LABEL, ENV_BADGE_COLOR } from '../config/env';

const { Header, Sider, Content } = AntLayout;
const { useBreakpoint } = Grid;

const Logo = styled.div`
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: ${(p) => (p.$collapsed ? '16px' : '20px')};
  color: ${(p) => p.$color};
`;

const StyledHeader = styled(Header)`
  padding: 0 ${(p) => (p.$mobile ? '12px' : '24px')};
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #f0f0f0;
`;

const StyledContent = styled(Content)`
  margin: ${(p) => (p.$mobile ? '12px 8px' : '24px')};
  padding: ${(p) => (p.$mobile ? '16px 12px' : '24px')};
  min-width: 0;
  background: #fff;
  border-radius: 8px;
  min-height: 360px;
`;

const menuItems = [
  { key: '/', icon: <DashboardOutlined />, label: '대시보드' },
  { key: '/growth', icon: <RiseOutlined />, label: '핵심 성장 지표' },
  { key: '/ops-metrics', icon: <FundOutlined />, label: '운영 지표' },
  { key: '/fandom-categories', icon: <TagsOutlined />, label: '팬덤 카테고리' },
  { key: '/fandom-targets', icon: <AimOutlined />, label: '팬덤 타겟' },
  { key: '/stores', icon: <ShopOutlined />, label: '스토어' },
  { key: '/store-reports', icon: <WarningOutlined />, label: '스토어 신고/수정' },
  { key: '/regions', icon: <EnvironmentOutlined />, label: '탐험 지역' },
  { key: '/review-reports', icon: <CommentOutlined />, label: '리뷰/댓글 신고' },
  { key: '/users', icon: <UserOutlined />, label: '유저' },
  { key: '/morees', icon: <SmileOutlined />, label: '모리' },
  { key: '/bookmark-icons', icon: <BookOutlined />, label: '북마크 아이콘' },
  { key: '/app-notices', icon: <MobileOutlined />, label: '앱 업데이트 팝업' },
  { key: '/notifications', icon: <BellOutlined />, label: '푸시 알림 (QA)' },
  {
    key: 'lab',
    icon: <ExperimentOutlined />,
    label: '실험실',
    children: [
      { key: '/lab/popup-thumbnail', label: '팝업 썸네일' },
      { key: '/lab/playground', label: '놀이터' },
    ],
  },
  { key: '/metrics', icon: <LineChartOutlined />, label: '서버 메트릭' },
];

// Routes that share another route's menu item (tabs of the same page).
const MENU_KEY_ALIASES = { '/review-comment-reports': '/review-reports' };

export default function Layout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { token: themeToken } = theme.useToken();
  const screens = useBreakpoint();
  const isMobile = screens.md === false;

  const handleLogout = () => {
    sessionStorage.removeItem('masterToken');
    navigate('/login');
  };

  const handleMenuClick = ({ key }) => {
    navigate(key);
    setDrawerOpen(false);
  };

  const logo = (folded) => (
    <Logo $collapsed={folded} $color={themeToken.colorPrimary}>
      {folded ? 'M' : `Moree Admin`}
      {!folded && <span style={{ fontSize: 11, marginLeft: 6, opacity: 0.85 }}>{ENV_LABEL}</span>}
    </Logo>
  );

  const menu = (
    <Menu
      mode="inline"
      defaultOpenKeys={location.pathname.startsWith('/lab') ? ['lab'] : []}
      selectedKeys={[MENU_KEY_ALIASES[location.pathname] || location.pathname]}
      items={menuItems}
      onClick={handleMenuClick}
      style={{ borderInlineEnd: 'none' }}
    />
  );

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      {isMobile ? (
        <Drawer
          placement="left"
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          size={240}
          closable={false}
          styles={{ body: { padding: 0 } }}
        >
          {logo(false)}
          {menu}
        </Drawer>
      ) : (
        <Sider trigger={null} collapsible collapsed={collapsed} theme="light">
          {logo(collapsed)}
          {menu}
        </Sider>
      )}
      <AntLayout style={{ minWidth: 0 }}>
        <StyledHeader $mobile={isMobile} style={{ borderTop: `3px solid ${ENV_BADGE_COLOR}` }}>
          <Button
            type="text"
            icon={isMobile || collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => (isMobile ? setDrawerOpen(true) : setCollapsed(!collapsed))}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 4 : 16 }}>
            <EnvBadge />
            <Button type="text" icon={<LogoutOutlined />} onClick={handleLogout}>
              {!isMobile && '로그아웃'}
            </Button>
          </div>
        </StyledHeader>
        <StyledContent $mobile={isMobile}>{children}</StyledContent>
      </AntLayout>
    </AntLayout>
  );
}
