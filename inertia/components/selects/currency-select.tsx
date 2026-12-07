import { Select, SelectProps } from 'antd'

const options: SelectProps['options'] = [
  { label: 'CNY - China', value: 'CNY' },
  { label: 'IDR - Indonesia', value: 'IDR' },
  { label: 'USD - United States dollar', value: 'USD' },
]

export function CurrencySelect(props: SelectProps) {
  return (
    <Select
      {...props}
      showSearch={{ optionFilterProp: 'label' }}
      style={{ minWidth: '10rem' }}
      options={options}
    />
  )
}
