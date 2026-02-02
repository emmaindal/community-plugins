/*
 * Copyright 2024 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import { useNavigate } from 'react-router-dom';
import { useRouteRef } from '@backstage/core-plugin-api';
import { useAnnouncementsTranslation } from '@backstage-community/plugin-announcements-react';
import { Box, ButtonIcon, Menu, MenuItem, MenuTrigger } from '@backstage/ui';
import { RiMore2Line, RiFileTextLine } from '@remixicon/react';
import { announcementAdminRouteRef } from '../../routes';

export function ContextMenu() {
  const announcementsLink = useRouteRef(announcementAdminRouteRef);
  const navigate = useNavigate();
  const { t } = useAnnouncementsTranslation();

  return (
    <Box data-testid="announcements-context-menu">
      <MenuTrigger>
        <ButtonIcon
          aria-label="more"
          data-testid="menu-button"
          icon={<RiMore2Line />}
          variant="secondary"
        />
        <Menu>
          <MenuItem onAction={() => navigate(announcementsLink())}>
            <RiFileTextLine size={16} />
            {t('announcementsPage.contextMenu.admin')}
          </MenuItem>
        </Menu>
      </MenuTrigger>
    </Box>
  );
}
