import { GlobalOutlined, LogoutOutlined, MoonOutlined, SettingOutlined } from '@ant-design/icons';
import { Button, Dropdown, Switch, type MenuProps } from 'antd';
import { useState, type ReactElement, type ReactNode } from 'react';
import { usePreferencias } from '@/providers/PreferenciasProvider';
import './MenuPreferencias.css';

/** Tema e idioma, con el cierre de sesión si lo hay. Sin hijo, lo abre un botón de ajustes. */
export function MenuPreferencias({
  children,
  alSalir,
}: {
  children?: ReactElement;
  alSalir?: () => void;
}) {
  const { tema, cambiarTema, idioma, cambiarIdioma } = usePreferencias();
  const [abierto, setAbierto] = useState(false);
  const opcion = (key: string, icon: ReactNode, texto: string, activa: boolean) => ({
    key,
    icon,
    role: 'menuitemcheckbox',
    'aria-checked': activa,
    label: (
      <span className="preferencias__opcion">
        {texto}
        <Switch size="small" checked={activa} tabIndex={-1} aria-hidden />
      </span>
    ),
  });
  const menu: MenuProps = {
    selectable: false,
    items: [
      opcion('tema', <MoonOutlined />, 'Tema oscuro', tema === 'oscuro'),
      opcion('idioma', <GlobalOutlined />, 'English', idioma === 'en'),
      ...(alSalir
        ? [
            { type: 'divider' as const },
            { key: 'salir', icon: <LogoutOutlined />, label: 'Cerrar sesión' },
          ]
        : []),
    ],
    onClick: ({ key }) => {
      if (key === 'tema') cambiarTema(tema === 'oscuro' ? 'claro' : 'oscuro');
      if (key === 'idioma') cambiarIdioma(idioma === 'en' ? 'es' : 'en');
      if (key === 'salir') {
        setAbierto(false);
        alSalir?.();
      }
    },
  };
  return (
    <Dropdown
      menu={menu}
      trigger={['click']}
      placement="bottomRight"
      overlayClassName="preferencias"
      open={abierto}
      // Sigue abierto al cambiar una preferencia, para ver el resultado
      onOpenChange={(v, { source }) => (source === 'trigger' || v) && setAbierto(v)}
    >
      {children ?? <Button shape="circle" icon={<SettingOutlined />} aria-label="Preferencias" />}
    </Dropdown>
  );
}
