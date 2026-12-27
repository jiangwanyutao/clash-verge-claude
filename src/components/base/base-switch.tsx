import { styled } from '@mui/material/styles'
import { default as MuiSwitch, SwitchProps } from '@mui/material/Switch'

/**
 * MUI Switch delivers the boolean as the second onChange argument, so
 * switch handlers use this adapter to stay boolean-only.
 */
export const switchChangeValue = (_event: unknown, value: boolean): boolean =>
  value

export const Switch = styled((props: SwitchProps) => (
  <MuiSwitch
    focusVisibleClassName=".Mui-focusVisible"
    disableRipple
    {...props}
  />
))(({ theme }) => ({
  width: 36,
  height: 20,
  padding: 0,
  marginRight: 1,
  '& .MuiSwitch-switchBase': {
    padding: 0,
    margin: 3,
    transitionDuration: '170ms',
    transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
    '&.Mui-checked': {
      transform: 'translateX(16px)',
      color: '#fff',
      '& + .MuiSwitch-track': {
        backgroundColor: theme.palette.primary.main,
        opacity: 1,
        border: 0,
      },
      '&.Mui-disabled + .MuiSwitch-track': {
        opacity: 0.45,
      },
    },
    '&.Mui-disabled .MuiSwitch-thumb': {
      color:
        theme.palette.mode === 'light'
          ? theme.palette.grey[100]
          : theme.palette.grey[600],
    },
    '&.Mui-disabled + .MuiSwitch-track': {
      opacity: theme.palette.mode === 'light' ? 0.6 : 0.3,
    },
  },
  '& .MuiSwitch-thumb': {
    boxSizing: 'border-box',
    width: 14,
    height: 14,
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.22)',
  },
  '& .MuiSwitch-track': {
    borderRadius: 999,
    backgroundColor: 'var(--fc-inset)',
    opacity: 1,
    transition: 'background-color 170ms ease-out',
  },
}))
