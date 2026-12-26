'use client';

import { createCache, extractStyle, StyleProvider } from '@ant-design/cssinjs';
import type Entity from '@ant-design/cssinjs/es/Cache';
import { useTheme } from '@/app/hooks/useTheme';
import { App, ConfigProvider, theme as antdTheme } from 'antd';
import { useServerInsertedHTML } from 'next/navigation';
import React from 'react';

const StyledComponentsRegistry = ({ children }: React.PropsWithChildren) => {
    const cache = React.useMemo<Entity>(() => createCache(), []);
    const theme = useTheme();
    useServerInsertedHTML(() => (
        <style id="antd" dangerouslySetInnerHTML={{ __html: extractStyle(cache, true) }} />
    ));
    return (
        <StyleProvider cache={cache}>
            <ConfigProvider
                theme={{
                    algorithm: theme === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
                    token: {
                        colorPrimary: theme === 'dark' ? '#60a5fa' : '#1d4ed8',
                        colorInfo: theme === 'dark' ? '#60a5fa' : '#1d4ed8',
                        colorLink: theme === 'dark' ? '#7dd3fc' : '#1d4ed8',
                        colorLinkHover: theme === 'dark' ? '#93c5fd' : '#1e40af',
                        colorText: theme === 'dark' ? '#edf4ff' : '#0f172a',
                        colorTextSecondary: theme === 'dark' ? '#94a3b8' : '#607089',
                        colorBgContainer: theme === 'dark' ? '#0d192b' : '#ffffff',
                        colorBgElevated: theme === 'dark' ? '#0f1e33' : '#ffffff',
                        colorBorder: theme === 'dark' ? '#1e3350' : '#d7dfeb',
                        borderRadius: 12,
                        borderRadiusLG: 18,
                        controlHeightLG: 48,
                        fontFamily: 'var(--font-inter), "Avenir Next", Arial, sans-serif',
                    },
                    components: {
                        Select: {
                            selectorBg: theme === 'dark' ? '#0b121f' : '#ffffff',
                            optionSelectedBg: theme === 'dark' ? 'rgba(37, 99, 235, 0.28)' : '#eff6ff',
                            optionActiveBg: theme === 'dark' ? 'rgba(59, 130, 246, 0.16)' : '#f1f5f9',
                        },
                    },
                }}
            >
                <App>
                    {children}
                </App>
            </ConfigProvider>
        </StyleProvider>
    );
};

export default StyledComponentsRegistry;
