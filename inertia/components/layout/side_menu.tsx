import { Space, Button, Popover, Tooltip } from 'antd'
import { router, usePage } from '@inertiajs/react'
import type { SharedProps } from '@adonisjs/inertia/types'
import type { ReactNode } from 'react'
import {
  Boxes,
  ArrowLeftRight,
  Component,
  Database,
  Download,
  Grid2x2,
  // House,
  IdCard,
  MapPin,
  Parentheses,
  PackageCheck,
  Pyramid,
  QrCode,
  ShoppingBasket,
  Zap,
  ClipboardList,
  Sigma,
  Send,
  Tags,
  Tally5,
  Truck,
  Ungroup,
  Users,
  Warehouse,
  ScanBarcode,
  ChartColumn,
  Coins,
  BellRing,
  BookOpenText,
  Sparkles,
  Ruler,
} from 'lucide-react'
import type { NavigationPermissionKey } from '#services/navigation_authorization'

type MenuItem = {
  key: string
  icon: ReactNode
  title: string
  url: string
  permissionKey: NavigationPermissionKey
  children?: MenuItem[]
}

export const menuItems: MenuItem[] = [
  {
    key: 'docs',
    icon: <BookOpenText />,
    title: 'Dokumentasi',
    url: '/docs',
    permissionKey: 'docs',
    // children: [
    //   {
    //     title: 'Warehouse Stock Value',
    //     key: 'reporting/warehouse-stock-value',
    //     icon: <Coins />,
    //     url: '/reporting/warehouse-stock-value',
    //     permissionKey: 'warehouseValue',
    //   },
    // ],
  },
  {
    key: 'master',
    icon: <Database />,
    title: 'Master Data',
    url: '/master',
    permissionKey: 'master',
    children: [
      {
        title: 'Lokasi',
        key: 'master/locations',
        icon: <MapPin />,
        url: '/master/locations',
        permissionKey: 'master',
      },
      {
        title: 'Produk',
        key: 'master/products',
        icon: <Boxes />,
        url: '/master/products',
        permissionKey: 'master',
      },
      {
        title: 'Kategori Produk',
        key: 'master/product-categories',
        icon: <Grid2x2 />,
        url: '/master/product-categories',
        permissionKey: 'master',
      },
      {
        title: 'Tipe Produk',
        key: 'master/product-types',
        icon: <Ungroup />,
        url: '/master/product-types',
        permissionKey: 'master',
      },
      {
        title: 'Person',
        key: 'master/persons',
        icon: <Users />,
        url: '/master/persons',
        permissionKey: 'master',
      },
      {
        title: 'Gudang',
        key: 'master/warehouses',
        icon: <Warehouse />,
        url: '/master/warehouses',
        permissionKey: 'master',
      },
      {
        title: 'Satuan Produk',
        key: 'master/product-units',
        icon: <Tags />,
        url: '/master/product-units',
        permissionKey: 'master',
      },
      {
        title: 'Divisi',
        key: 'master/divisions',
        icon: <Component />,
        url: '/master/divisions',
        permissionKey: 'master',
      },
      {
        title: 'Supplier',
        key: 'master/suppliers',
        icon: <Truck />,
        url: '/master/suppliers',
        permissionKey: 'master',
      },
      {
        title: 'Kontak Supplier',
        key: 'master/supplier-contacts',
        icon: <IdCard />,
        url: '/master/supplier-contacts',
        permissionKey: 'master',
      },
      {
        title: 'Template Kalkulasi',
        key: 'master/calculation-templates',
        icon: <Pyramid />,
        url: '/master/calculation-templates',
        permissionKey: 'master',
      },
      {
        title: 'Item Kalkulasi',
        key: 'master/calculation-items',
        icon: <Tally5 />,
        url: '/master/calculation-items',
        permissionKey: 'master',
      },
      {
        title: 'Operand Kalkulasi',
        key: 'master/calculation-operands',
        icon: <Parentheses />,
        url: '/master/calculation-operands',
        permissionKey: 'master',
      },
    ],
  },
  {
    key: 'purchase-requests',
    icon: <ClipboardList />,
    url: '/purchase-requests',
    title: 'Purchase Request',
    permissionKey: 'purchaseRequests',
  },
  {
    key: 'purchase-batches',
    icon: <Truck />,
    url: '/purchase-batches',
    title: 'Keberangkatan',
    permissionKey: 'purchaseBatches',
  },
  {
    key: 'purchase',
    icon: <ShoppingBasket />,
    url: '/purchase-ai/list',
    title: 'Pembelian',
    permissionKey: 'purchase',
  },
  {
    key: 'purchase-simple',
    icon: <Zap />,
    url: '/purchase-simple',
    title: 'Pembelian Cepat',
    permissionKey: 'purchaseLegacy',
  },
  {
    key: 'purchase-ai',
    icon: <Sparkles />,
    url: '/purchase-ai',
    title: 'Pembelian AI Baru',
    permissionKey: 'purchaseAi',
  },
  {
    key: 'purchase-measure',
    icon: <Ruler />,
    url: '/purchasing/ukur',
    title: 'Ukur Barang',
    permissionKey: 'purchaseMeasure',
  },
  {
    key: 'purchase-legacy',
    icon: <ShoppingBasket />,
    url: '/purchase',
    title: 'Pembelian Legacy (read-only)',
    permissionKey: 'purchaseLegacy',
  },
  {
    key: 'marking-codes',
    icon: <QrCode />,
    url: '/marking-codes',
    title: 'Marking Code',
    permissionKey: 'markingCodes',
  },
  {
    key: 'purchase-tracking',
    icon: <MapPin />,
    url: '/purchase-tracking',
    title: 'Tracking Pembelian',
    permissionKey: 'purchaseTracking',
  },
  {
    key: 'inbound',
    icon: <Download />,
    url: '/inbound',
    title: 'Inbound',
    permissionKey: 'inbound',
  },
  {
    key: 'storage',
    icon: <PackageCheck />,
    url: '/storage',
    title: 'Penyimpanan',
    permissionKey: 'storage',
  },
  {
    key: 'warehouses',
    icon: <Warehouse />,
    url: '/warehouses',
    title: 'Gudang',
    permissionKey: 'warehouses',
  },
  {
    key: 'stocks',
    icon: <Boxes />,
    url: '/stocks',
    title: 'Stok',
    permissionKey: 'stocks',
  },
  {
    key: 'component-stocks',
    icon: <Component />,
    url: '/component-stocks',
    title: 'Stok Komponen',
    permissionKey: 'stocks',
  },
  {
    key: 'outbound',
    icon: <Send />,
    url: '/outbound',
    title: 'Outbound',
    permissionKey: 'outbound',
  },
  {
    key: 'stock-units',
    icon: <ScanBarcode />,
    url: '/stock-units',
    title: 'Stock Unit',
    permissionKey: 'stocks',
  },
  {
    key: 'stock-movements',
    icon: <ArrowLeftRight />,
    url: '/stock-movements',
    title: 'Stock Movement',
    permissionKey: 'stockMovements',
  },
  {
    key: 'reporting',
    icon: <ChartColumn />,
    title: 'Reporting',
    url: '/reporting',
    permissionKey: 'reports',
    children: [
      {
        title: 'Warehouse Stock Value',
        key: 'reporting/warehouse-stock-value',
        icon: <Coins />,
        url: '/reporting/warehouse-stock-value',
        permissionKey: 'warehouseValue',
      },
      {
        title: 'Branch Monthly Spending',
        key: 'reporting/branch-monthly-spending',
        icon: <ChartColumn />,
        url: '/reporting/branch-monthly-spending',
        permissionKey: 'branchSpending',
      },
      {
        title: 'Expiring Goods',
        key: 'reporting/expiring-goods',
        icon: <BellRing />,
        url: '/reporting/expiring-goods',
        permissionKey: 'expiringGoods',
      },
    ],
  },
  // {
  //   key: 'stock-transfers',
  //   icon: <Send />,
  //   url: '/stock-transfers',
  //   title: 'Transfer Antar Gudang',
  // },
  {
    key: 'calculation-results',
    icon: <Sigma />,
    url: '/calculation-results',
    title: 'Hasil Kalkulasi',
    permissionKey: 'calculationResults',
  },
]

export default function SideMenu() {
  const {
    url,
    props: {
      auth: { navigation },
    },
  } = usePage<SharedProps>()

  const isActive = (itemUrl: string) => {
    if (itemUrl === '/') {
      return url === '/'
    }

    return url === itemUrl || url.startsWith(itemUrl + '/')
  }

  const visibleItems = menuItems
    .map((item) => ({
      ...item,
      children: item.children?.filter((child) => navigation[child.permissionKey]),
    }))
    .filter(
      (item) => navigation[item.permissionKey] && (!item.children || item.children.length > 0)
    )

  return (
    <Space
      vertical
      style={{ width: '100%', padding: '1rem 0', position: 'sticky', top: '4rem' }}
      align="end"
    >
      {visibleItems.map((item) => {
        const active = isActive(item.url)

        if (item.children) {
          return (
            <Popover
              key={item.key}
              trigger="click"
              placement="right"
              title={item.title}
              content={
                <Space wrap style={{ width: '14.5rem' }}>
                  {item.children.map((d) => {
                    const activeChild = isActive(d.url)

                    return (
                      <Tooltip key={d.key} title={d.title}>
                        <Button
                          size="large"
                          icon={d.icon}
                          type={activeChild ? 'primary' : 'default'}
                          onClick={() => router.visit(d.url)}
                        />
                      </Tooltip>
                    )
                  })}
                </Space>
              }
            >
              <Tooltip title={item.title} placement="right">
                <Button size="large" icon={item.icon} type={active ? 'primary' : 'default'} />
              </Tooltip>
            </Popover>
          )
        }

        return (
          <Tooltip key={item.key} title={item.title} placement="right">
            <Button
              size="large"
              icon={item.icon}
              type={active ? 'primary' : 'default'}
              onClick={() => router.visit(item.url)}
            />
          </Tooltip>
        )
      })}
    </Space>
  )
}
