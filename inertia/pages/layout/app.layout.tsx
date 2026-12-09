import { Avatar, Button, ConfigProvider, Drawer, Layout, Popover, Space, theme } from 'antd'
import { ReactNode, useCallback, useEffect, useState } from 'react'
import {
  ClipboardList,
  LogOut,
  Menu as MenuIcon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Ruler,
  ShoppingCart,
  User2,
} from 'lucide-react'
import SideMenu from '~/components/layout/side_menu'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '~/helpers/query_client'
// This app has no Tuyau client/provider, so use Inertia's regular href-based Link.
// eslint-disable-next-line @adonisjs/prefer-adonisjs-inertia-link
import { Link, router, usePage } from '@inertiajs/react'
import type { SharedProps } from '@adonisjs/inertia/types'
import useIsMobile from '~/hooks/use_is_mobile'
import { MessageProvider } from '~/context/message_provider'
import { snakeToTitleCase } from '~/helpers/common.helper'

const { Header, Content, Sider } = Layout

export function AppLayout({ children }: Props) {
  const {
    props: {
      auth: { user },
    },
  } = usePage<SharedProps>()
  const [collapsed, setCollapsed] = useState(false)
  const mobile = useIsMobile()
  const path = typeof window === 'undefined' ? '' : window.location.pathname

  const {
    token: { borderRadiusLG, colorBgLayout },
  } = theme.useToken()

  const handleLogout = useCallback(() => {
    router.post('/logout')
  }, [])

  useEffect(() => {
    if (mobile) {
      setCollapsed(true)
    } else {
      setCollapsed(false)
    }
  }, [mobile])

  return (
    <QueryClientProvider client={queryClient}>
      <ConfigProvider theme={{ token: { colorPrimary: '#533455' } }}>
        <MessageProvider>
          <Layout>
            <Header
              className="app-header"
              style={{
                background: '#533455',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                position: 'sticky',
                top: 0,
                zIndex: 100,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Button
                  size="large"
                  aria-label={collapsed ? 'Buka menu' : 'Ciutkan menu'}
                  aria-expanded={!collapsed}
                  icon={
                    collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />
                  }
                  onClick={() => setCollapsed(!collapsed)}
                  style={{ color: '#533455', minWidth: 44, minHeight: 44 }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'white' }}>
                  <ShoppingCart strokeWidth={3} size={24} />
                  {!mobile && <b style={{ fontSize: '1.4rem' }}>DSI Purchase</b>}
                </div>
              </div>
              <Popover
                trigger={'click'}
                content={
                  <Button onClick={handleLogout} danger icon={<LogOut size={18} />}>
                    Logout
                  </Button>
                }
                placement="left"
              >
                {/* <Button color="primary" variant="text" icon={}>
                  {user.username}
                </Button> */}
                <Space style={{ cursor: 'pointer' }} styles={{ item: { lineHeight: 'normal' } }}>
                  <Space vertical size={0} align="end">
                    <Space>
                      {user?.fullName && (
                        <span style={{ color: 'white', fontWeight: 'bold' }}>{user.fullName}</span>
                      )}
                      <span style={{ color: 'white', fontWeight: 'bold' }}>({user?.username})</span>
                    </Space>
                    <span style={{ color: 'white' }}>{snakeToTitleCase(user?.role)}</span>
                  </Space>
                  <Avatar icon={<User2 size={18} />} />
                </Space>
              </Popover>
            </Header>
            <Layout>
              {mobile ? (
                <Drawer
                  title="Menu"
                  placement="left"
                  width={288}
                  open={!collapsed}
                  onClose={() => setCollapsed(true)}
                  styles={{ body: { padding: 0 } }}
                >
                  <SideMenu drawer onNavigate={() => setCollapsed(true)} />
                </Drawer>
              ) : (
                <Sider
                  collapsed={collapsed}
                  style={{ background: colorBgLayout }}
                  collapsedWidth={80}
                  width={'17rem'}
                >
                  <SideMenu collapsed={collapsed} />
                </Sider>
              )}
              <Content
                className="app-main-content"
                style={{ padding: '1rem', paddingBottom: mobile ? '6rem' : '1rem' }}
              >
                <div
                  className="app-layout-body"
                  style={{
                    borderRadius: borderRadiusLG,
                  }}
                >
                  {children}
                </div>
              </Content>
            </Layout>
            {mobile && (
              <nav className="app-mobile-nav" aria-label="Navigasi cepat">
                <Link
                  href="/purchase-ai/list"
                  className={
                    path === '/purchase' || path.startsWith('/purchase-ai/') ? 'active' : ''
                  }
                >
                  <ClipboardList size={20} />
                  <span>Daftar</span>
                </Link>
                <Link href="/purchase-ai" className={path === '/purchase-ai' ? 'active' : ''}>
                  <Plus size={20} />
                  <span>Pembelian baru</span>
                </Link>
                <Link href="/purchasing/ukur">
                  <Ruler size={20} />
                  <span>Ukur barang</span>
                </Link>
                <button type="button" onClick={() => setCollapsed(false)}>
                  <MenuIcon size={20} />
                  <span>Menu</span>
                </button>
              </nav>
            )}
          </Layout>
        </MessageProvider>
      </ConfigProvider>
    </QueryClientProvider>
  )
}

type Props = {
  children: ReactNode
}
