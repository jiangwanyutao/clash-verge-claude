import { Select, SelectProps, styled } from '@mui/material'

export const BaseStyledSelect = styled((props: SelectProps<string>) => {
  return (
    <Select
      size="small"
      autoComplete="new-password"
      sx={{
        minWidth: 112,
        height: 30,
        borderRadius: '999px',
        bgcolor: 'var(--fc-card)',
        boxShadow: 'var(--fc-card-shadow)',
        '& .MuiOutlinedInput-notchedOutline': {
          borderColor: 'var(--fc-line)',
        },
        '& .MuiSelect-select': {
          display: 'flex',
          alignItems: 'center',
          height: '100%',
          minHeight: 'unset',
          boxSizing: 'border-box',
          py: 0,
          pl: '12px',
          pr: '28px !important',
          fontSize: 12,
          fontWeight: 600,
          lineHeight: 1.2,
        },
      }}
      {...props}
    />
  )
})(() => ({}))
