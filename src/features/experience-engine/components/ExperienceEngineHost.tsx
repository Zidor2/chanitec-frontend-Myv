import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { mockExperienceEngineConfig } from '../core/mockConfig';
import { ExperienceEngineOverlay } from '../overlay/ExperienceEngineOverlay';
import { experienceEngineStyles } from '../styles/experienceEngineStyles';

const hostAttribute = 'data-chanitec-experience-engine';

interface ExperienceEngineHostProps {
  enabled: boolean;
  isAdmin: boolean;
  isSudo?: boolean;
}

export const ExperienceEngineHost = ({
  enabled,
  isAdmin,
  isSudo = false,
}: ExperienceEngineHostProps) => {
  const [mountNode, setMountNode] = useState<HTMLDivElement | null>(null);
  const location = useLocation();

  useEffect(() => {
    if (!enabled || !mockExperienceEngineConfig.enabled) {
      setMountNode(null);
      return;
    }

    const host = document.createElement('div');
    host.setAttribute(hostAttribute, 'true');
    const shadowRoot = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    const node = document.createElement('div');
    style.textContent = experienceEngineStyles;
    shadowRoot.append(style, node);
    document.body.appendChild(host);
    setMountNode(node);

    return () => {
      setMountNode(null);
      host.remove();
    };
  }, [enabled]);

  if (!mountNode) {
    return null;
  }

  return createPortal(
    <ExperienceEngineOverlay
      adapter={{
        currentPath: location.pathname,
        isAdmin,
        isSudo,
      }}
      config={mockExperienceEngineConfig}
    />,
    mountNode
  );
};
