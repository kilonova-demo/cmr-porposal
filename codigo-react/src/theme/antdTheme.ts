import { theme, type ThemeConfig } from 'antd';
import { tokensDe, type Tema } from './tokens';

/** Configuración de Ant Design a partir de los tokens. */
export const crearTema = (tema: Tema): ThemeConfig => {
  const tokens = tokensDe(tema);
  const oscuro = tema === 'oscuro';
  return {
    algorithm: oscuro ? theme.darkAlgorithm : theme.defaultAlgorithm,
    cssVar: true,
    token: {
      fontFamily: tokens.letra,
      fontSize: 15,
      colorPrimary: tokens.azul,
      colorInfo: tokens.azul,
      colorLink: tokens['azul-texto'],
      colorSuccess: tokens.verde,
      colorWarning: tokens.ambar,
      colorError: tokens.rojo,
      colorText: tokens.tinta,
      colorTextSecondary: tokens['tinta-2'],
      colorTextTertiary: tokens['tinta-2'],
      colorTextDescription: tokens['tinta-2'],
      colorTextPlaceholder: oscuro ? '#9aa4d0' : '#646c92',
      colorBgContainer: tokens.panel,
      colorBgElevated: oscuro ? tokens['panel-2'] : tokens.panel,
      colorBorder: oscuro ? '#55639f' : '#a5afd6',
      colorBorderSecondary: tokens.borde,
      colorSplit: oscuro ? tokens.borde : '#e3e6f7',
      borderRadius: 12,
      borderRadiusLG: 18,
      borderRadiusSM: 9,
      controlHeight: 42,
      controlHeightSM: 34,
      controlOutline: 'rgb(79 116 245 / 0.22)',
      controlOutlineWidth: 4,
    },
    components: {
      Button: {
        fontWeight: 600,
        primaryShadow: 'none',
        defaultShadow: 'none',
        dangerShadow: 'none',
        paddingInline: 18,
        paddingInlineSM: 13,
      },
      Table: { headerColor: tokens.tinta, cellPaddingBlock: 13, cellPaddingInline: 14 },
      Tabs: { itemSelectedColor: tokens['azul-texto'], itemHoverColor: tokens['azul-texto'] },
      Form: { itemMarginBottom: 18, verticalLabelPadding: '0 0 5px' },
      Select: { optionSelectedBg: tokens['azul-suave'] },
    },
  };
};

/** Barra de la demostración, sobre fondo oscuro. */
export const TEMA_BARRA: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    controlHeightSM: 30,
    fontSize: 12,
    colorPrimary: '#1f5fc4',
    colorText: '#ffffff',
    colorBgContainer: '#1a2542',
    colorBgElevated: '#1a2542',
    colorBorder: '#7f92be',
  },
};
