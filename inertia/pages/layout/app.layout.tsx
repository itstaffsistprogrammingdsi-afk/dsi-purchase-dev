import { Avatar, Button, ConfigProvider, Drawer, Layout, Popover, Space, theme } from 'antd'
import { ReactNode, useCallback, useEffect, useState } from 'react'
import { LogOut, PanelLeftClose, PanelLeftOpen, ShoppingCart, User2 } from 'lucide-react'
import SideMenu from '~/components/layout/side_menu'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '~/helpers/query_client'
import { router, usePage } from '@inertiajs/react'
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
                  style={{ color: '#533455' }}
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
              <Content style={{ padding: '1rem' }}>
                <div
                  style={{
                    minHeight: 'calc(100vh - 6rem)',
                    borderRadius: borderRadiusLG,
                  }}
                >
                  {children}
                </div>
              </Content>
            </Layout>
          </Layout>
        </MessageProvider>
      </ConfigProvider>
    </QueryClientProvider>
  )
}

type Props = {
  children: ReactNode
}
