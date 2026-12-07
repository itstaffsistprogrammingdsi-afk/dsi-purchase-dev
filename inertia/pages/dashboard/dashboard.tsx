import { Card, Flex, Space, Steps, theme } from 'antd'
import { AppLayout } from '../layout/app.layout'
import { Head } from '@inertiajs/react'

const content = 'This is a content'

export default function Page() {
  const { token } = theme.useToken()
  const items = [
    {
      title: 'Finished',
      content,
    },
    {
      title: 'In Process',
      content,
    },
    {
      title: 'Waiting',
      content,
    },
  ]

  return (
    <AppLayout>
      <Head title="Home" />

      <Card size="small">
        <Space style={{ width: '100%' }} vertical>
          <Steps current={1} status="error" items={items} />
          <Flex vertical>
            <Steps type="inline" current={1} items={items} />
            <Steps
              type="inline"
              current={4}
              items={items}
              status="finish"
              styles={{
                itemTitle: {
                  color: token.colorPrimaryText,
                },
                itemSubtitle: {
                  color: token.colorPrimaryTextActive,
                },
                itemRail: {
                  background: token.colorTextDisabled,
                },
              }}
            />
            <Steps type="inline" current={1} items={items.slice(2)} offset={2} />
          </Flex>
        </Space>
      </Card>
    </AppLayout>
  )
}
