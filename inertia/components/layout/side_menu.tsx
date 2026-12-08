import { Menu } from 'antd'
import type { MenuProps } from 'antd'
import { router, usePage } from '@inertiajs/react'
import type { SharedProps } from '@adonisjs/inertia/types'
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import {
  Archive,
  ArrowLeftRight,
  BellRing,
  BookOpenText,
  Boxes,
  ChartColumn,
  ClipboardList,
  Coins,
  Component,
  Database,
  Download,
  FilePlus2,
  Grid2x2,
  IdCard,
  ListChecks,
  MapPin,
  PackageCheck,
  Parentheses,
  Pyramid,
  QrCode,
  ScanBarcode,
  Send,
  Sigma,
  ShoppingBasket,
  Tags,
  Tally5,
  Truck,
  Ungroup,
  Users,
  Warehouse,
  Zap,
} from 'lucide-react'
import type {
  NavigationAuthorization,
  NavigationPermissionKey,
} from '#services/navigation_authorization'

type MenuLink = {
  key: string
  title: string
  icon: ReactNode
  url: string
  permissionKey: NavigationPermissionKey
}

type MenuParent = {
  key: string
  title: string
  icon: ReactNode
  children: MenuLink[]
}

type MenuEntry = MenuLink | MenuParent

type MenuSection = {
  title: string
  items: MenuEntry[]
}

const menuSections: MenuSection[] = [
  {
    title: 'Pengadaan',
    items: [
      {
        key: '/purchase-requests',
        title: 'Purchase Request',
        icon: <ClipboardList />,
        url: '/purchase-requests',
        permissionKey: 'purchaseRequests',
      },
      {
        key: '/purchase-batches',
        title: 'Keberangkatan',
        icon: <Truck />,
        url: '/purchase-batches',
        permissionKey: 'purchaseBatches',
      },
      {
        key: 'purchase',
        title: 'Pembelian',
        icon: <ShoppingBasket />,
        children: [
          {
            key: '/purchase-ai/list',
            title: 'Daftar Pembelian',
            icon: <ListChecks />,
            url: '/purchase-ai/list',
            permissionKey: 'purchase',
          },
          {
            key: '/purchase-ai',
            title: 'Buat Pembelian',
            icon: <FilePlus2 />,
            url: '/purchase-ai',
            permissionKey: 'purchaseAi',
          },
          {
            key: '/purchase-simple',
            title: 'Pembelian Cepat',
            icon: <Zap />,
            url: '/purchase-simple',
            permissionKey: 'purchaseLegacy',
          },
          {
            key: '/purchase',
            title: 'Pembelian Lama',
            icon: <Archive />,
            url: '/purchase',
            permissionKey: 'purchaseLegacy',
          },
        ],
      },
      {
        key: '/purchase-tracking',
        title: 'Tracking Pembelian',
        icon: <MapPin />,
        url: '/purchase-tracking',
        permissionKey: 'purchaseTracking',
      },
    ],
  },
  {
    title: 'Gudang',
    items: [
      {
        key: '/inbound',
        title: 'Inbound',
        icon: <Download />,
        url: '/inbound',
        permissionKey: 'inbound',
      },
      {
        key: '/storage',
        title: 'Penyimpanan',
        icon: <PackageCheck />,
        url: '/storage',
        permissionKey: 'storage',
      },
      {
        key: '/outbound',
        title: 'Outbound',
        icon: <Send />,
        url: '/outbound',
        permissionKey: 'outbound',
      },
      {
        key: '/warehouses',
        title: 'Operasional Gudang',
        icon: <Warehouse />,
        url: '/warehouses',
        permissionKey: 'warehouses',
      },
    ],
  },
  {
    title: 'Inventori',
    items: [
      {
        key: '/stocks',
        title: 'Stok',
        icon: <Boxes />,
        url: '/stocks',
        permissionKey: 'stocks',
      },
      {
        key: '/component-stocks',
        title: 'Stok Komponen',
        icon: <Component />,
        url: '/component-stocks',
        permissionKey: 'stocks',
      },
      {
        key: '/stock-units',
        title: 'Stock Unit',
        icon: <ScanBarcode />,
        url: '/stock-units',
        permissionKey: 'stocks',
      },
      {
        key: '/stock-movements',
        title: 'Stock Movement',
        icon: <ArrowLeftRight />,
        url: '/stock-movements',
        permissionKey: 'stockMovements',
      },
      {
        key: '/marking-codes',
        title: 'Marking Code',
        icon: <QrCode />,
        url: '/marking-codes',
        permissionKey: 'markingCodes',
      },
      {
        key: '/calculation-results',
        title: 'Hasil Kalkulasi',
        icon: <Sigma />,
        url: '/calculation-results',
        permissionKey: 'calculationResults',
      },
    ],
  },
  {
    title: 'Laporan',
    items: [
      {
        key: 'reporting',
        title: 'Reporting',
        icon: <ChartColumn />,
        children: [
          {
            key: '/reporting/warehouse-stock-value',
            title: 'Warehouse Stock Value',
            icon: <Coins />,
            url: '/reporting/warehouse-stock-value',
            permissionKey: 'warehouseValue',
          },
          {
            key: '/reporting/branch-monthly-spending',
            title: 'Branch Monthly Spending',
            icon: <ChartColumn />,
            url: '/reporting/branch-monthly-spending',
            permissionKey: 'branchSpending',
          },
          {
            key: '/reporting/expiring-goods',
            title: 'Expiring Goods',
            icon: <BellRing />,
            url: '/reporting/expiring-goods',
            permissionKey: 'expiringGoods',
          },
        ],
      },
    ],
  },
  {
    title: 'Master Data',
    items: [
      {
        key: 'master',
        title: 'Master Data',
        icon: <Database />,
        children: [
          {
            key: '/master/products',
            title: 'Produk',
            icon: <Boxes />,
            url: '/master/products',
            permissionKey: 'master',
          },
          {
            key: '/master/product-categories',
            title: 'Kategori Produk',
            icon: <Grid2x2 />,
            url: '/master/product-categories',
            permissionKey: 'master',
          },
          {
            key: '/master/product-types',
            title: 'Tipe Produk',
            icon: <Ungroup />,
            url: '/master/product-types',
            permissionKey: 'master',
          },
          {
            key: '/master/product-units',
            title: 'Satuan Produk',
            icon: <Tags />,
            url: '/master/product-units',
            permissionKey: 'master',
          },
          {
            key: '/master/locations',
            title: 'Lokasi',
            icon: <MapPin />,
            url: '/master/locations',
            permissionKey: 'master',
          },
          {
            key: '/master/warehouses',
            title: 'Data Gudang',
            icon: <Warehouse />,
            url: '/master/warehouses',
            permissionKey: 'master',
          },
          {
            key: '/master/persons',
            title: 'Person',
            icon: <Users />,
            url: '/master/persons',
            permissionKey: 'master',
          },
          {
            key: '/master/divisions',
            title: 'Divisi',
            icon: <Component />,
            url: '/master/divisions',
            permissionKey: 'master',
          },
          {
            key: '/master/suppliers',
            title: 'Supplier',
            icon: <Truck />,
            url: '/master/suppliers',
            permissionKey: 'master',
          },
          {
            key: '/master/supplier-contacts',
            title: 'Kontak Supplier',
            icon: <IdCard />,
            url: '/master/supplier-contacts',
            permissionKey: 'master',
          },
          {
            key: '/master/calculation-templates',
            title: 'Template Kalkulasi',
            icon: <Pyramid />,
            url: '/master/calculation-templates',
            permissionKey: 'master',
          },
          {
            key: '/master/calculation-items',
            title: 'Item Kalkulasi',
            icon: <Tally5 />,
            url: '/master/calculation-items',
            permissionKey: 'master',
          },
          {
            key: '/master/calculation-operands',
            title: 'Operand Kalkulasi',
            icon: <Parentheses />,
            url: '/master/calculation-operands',
            permissionKey: 'master',
          },
        ],
      },
    ],
  },
  {
    title: 'Bantuan',
    items: [
      {
        key: '/docs',
        title: 'Dokumentasi',
        icon: <BookOpenText />,
        url: '/docs',
        permissionKey: 'docs',
      },
    ],
  },
]

const allLinkUrls = menuSections
  .flatMap((section) => section.items)
  .flatMap((entry) => ('children' in entry ? entry.children.map((child) => child.url) : [entry.url]))

function matchesUrl(current: string, target: string) {
  return current === target || current.startsWith(`${target}/`)
}

function activeUrlFor(current: string) {
  if (current.startsWith('/purchase-ai/') && current !== '/purchase-ai/list') {
    return '/purchase-ai/list'
  }

  return [...allLinkUrls]
    .filter((target) => matchesUrl(current, target))
    .sort((a, b) => b.length - a.length)[0]
}

function parentKeysFor(current: string) {
  return menuSections.flatMap((section) =>
    section.items.flatMap((entry) =>
      'children' in entry && entry.children.some((child) => matchesUrl(current, child.url))
        ? [entry.key]
        : []
    )
  )
}

function buildMenuItems(navigation: NavigationAuthorization): NonNullable<MenuProps['items']> {
  return menuSections.flatMap((section) => {
    const children: NonNullable<MenuProps['items']> = []

    for (const entry of section.items) {
      if ('children' in entry) {
        const visibleChildren = entry.children.filter((child) => navigation[child.permissionKey])

        if (visibleChildren.length) {
          children.push({
            key: entry.key,
            icon: entry.icon,
            label: entry.title,
            children: visibleChildren.map((child) => ({
              key: child.url,
              icon: child.icon,
              label: child.title,
            })),
          })
        }
      } else if (navigation[entry.permissionKey]) {
        children.push({
          key: entry.url,
          icon: entry.icon,
          label: entry.title,
        })
      }
    }

    if (!children.length) return []

    return [
      {
        type: 'group' as const,
        key: `group-${section.title}`,
        label: section.title,
        children,
      },
    ]
  })
}

function buildCollapsedMenuItems(
  navigation: NavigationAuthorization
): NonNullable<MenuProps['items']> {
  return menuSections.flatMap((section) =>
    section.items.flatMap((entry) => {
      if ('children' in entry) {
        const visibleChildren = entry.children.filter((child) => navigation[child.permissionKey])

        if (!visibleChildren.length) return []

        return [
          {
            key: entry.key,
            icon: entry.icon,
            label: entry.title,
            children: visibleChildren.map((child) => ({
              key: child.url,
              icon: child.icon,
              label: child.title,
            })),
          },
        ]
      }

      if (!navigation[entry.permissionKey]) return []

      return [
        {
          key: entry.url,
          icon: entry.icon,
          label: entry.title,
        },
      ]
    })
  )
}

type Props = {
  collapsed?: boolean
  drawer?: boolean
  onNavigate?: () => void
}

export default function SideMenu({ collapsed = false, drawer = false, onNavigate }: Props) {
  const {
    url,
    props: {
      auth: { navigation },
    },
  } = usePage<SharedProps>()

  const activeKey = activeUrlFor(url)
  const [openKeys, setOpenKeys] = useState<string[]>(() => parentKeysFor(url))

  useEffect(() => {
    const next = parentKeysFor(url)
    if (!next.length) return

    setOpenKeys((previous) => [...new Set([...previous, ...next])])
  }, [url])

  const items = collapsed
    ? buildCollapsedMenuItems(navigation as NavigationAuthorization)
    : buildMenuItems(navigation as NavigationAuthorization)

  const handleClick: MenuProps['onClick'] = ({ key }) => {
    router.visit(key)
    onNavigate?.()
  }

  return (
    <nav
      aria-label="Navigasi utama"
      style={
        drawer
          ? { padding: '0.5rem 0' }
          : {
              position: 'sticky',
              top: '4rem',
              maxHeight: 'calc(100vh - 4rem)',
              overflowY: 'auto',
              padding: '0.5rem 0',
            }
      }
    >
      <Menu
        mode="inline"
        inlineCollapsed={collapsed}
        items={items}
        selectedKeys={activeKey ? [activeKey] : []}
        onClick={handleClick}
        {...(collapsed
          ? {}
          : { openKeys, onOpenChange: (keys: string[]) => setOpenKeys(keys) })}
        style={{ borderInlineEnd: 'none', background: 'transparent' }}
      />
    </nav>
  )
}
