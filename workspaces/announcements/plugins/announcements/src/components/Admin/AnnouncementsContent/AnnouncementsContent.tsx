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
import { useState, useMemo } from 'react';
import {
  ErrorPanel,
  Progress,
  Table,
  TableColumn,
  StatusOK,
  StatusPending,
} from '@backstage/core-components';
import { alertApiRef, useApi } from '@backstage/core-plugin-api';
import {
  announcementsApiRef,
  CreateAnnouncementRequest,
  useAnnouncementsTranslation,
  useCategories,
  useAnnouncementsPermissions,
} from '@backstage-community/plugin-announcements-react';
import {
  Announcement,
  announcementCreatePermission,
  Category,
} from '@backstage-community/plugin-announcements-common';
import useAsyncRetry from 'react-use/esm/useAsyncRetry';
import { useDeleteDialogState, DeleteDialog } from '../shared';
import { useNavigate } from 'react-router-dom';
import { AnnouncementForm } from './AnnouncementForm';
import slugify from 'slugify';
import { RequirePermission } from '@backstage/plugin-permission-react';
import { Box, Flex, Button, Grid, ButtonIcon, Text } from '@backstage/ui';
import { RiDeleteBinLine, RiEditLine, RiEyeLine } from '@remixicon/react';
import { DateTime } from 'luxon';

type AnnouncementsContentProps = {
  defaultInactive?: boolean;
};

export const AnnouncementsContent = ({
  defaultInactive,
}: AnnouncementsContentProps) => {
  const alertApi = useApi(alertApiRef);
  const announcementsApi = useApi(announcementsApiRef);
  const navigate = useNavigate();
  const { categories } = useCategories();
  const { t } = useAnnouncementsTranslation();
  const permissions = useAnnouncementsPermissions();

  const [showCreateAnnouncementForm, setShowCreateAnnouncementForm] =
    useState(false);
  const [editingAnnouncementId, setEditingAnnouncementId] = useState<
    string | null
  >(null);

  const {
    loading,
    error,
    value: announcements,
    retry,
  } = useAsyncRetry(async () => await announcementsApi.announcements({}));

  const {
    isOpen: isDeleteDialogOpen,
    open: openDeleteDialog,
    close: closeDeleteDialog,
    item: announcementToDelete,
  } = useDeleteDialogState<Announcement>();

  const onCreateButtonClick = () => {
    setShowCreateAnnouncementForm(!showCreateAnnouncementForm);
    setEditingAnnouncementId(null);
  };

  const onTitleClick = (announcement: Announcement) => {
    navigate(`/announcements/view/${announcement.id}`);
  };

  const onEdit = (announcement: Announcement) => {
    setEditingAnnouncementId(announcement.id);
    setShowCreateAnnouncementForm(false);
  };

  const onCancelEdit = () => {
    setEditingAnnouncementId(null);
  };

  const onCancelDelete = () => {
    closeDeleteDialog();
  };
  const onConfirmDelete = async () => {
    closeDeleteDialog();

    try {
      await announcementsApi.deleteAnnouncementByID(announcementToDelete!.id);

      alertApi.post({ message: 'Announcement deleted.', severity: 'success' });
    } catch (err) {
      alertApi.post({ message: (err as Error).message, severity: 'error' });
    }

    retry();
  };

  const onSubmit = async (request: CreateAnnouncementRequest) => {
    const { category } = request;

    const slugs = categories.map((c: Category) => c.slug);
    let alertMsg = t('admin.announcementsContent.alertMessage') as string;

    try {
      if (category) {
        const categorySlug = slugify(category, {
          lower: true,
        });
        if (slugs.indexOf(categorySlug) === -1) {
          alertMsg = alertMsg.replace('.', '');
          alertMsg = `${alertMsg} ${t(
            'admin.announcementsContent.alertMessageWithNewCategory',
          )} ${category}.`;

          await announcementsApi.createCategory({
            title: category,
          });
        }
      }

      await announcementsApi.createAnnouncement({
        ...request,
        category: request.category?.toLocaleLowerCase('en-US'),
      });
      alertApi.post({ message: alertMsg, severity: 'success' });

      setShowCreateAnnouncementForm(false);
      retry();
    } catch (err) {
      alertApi.post({ message: (err as Error).message, severity: 'error' });
    }
  };

  const onUpdate = async (request: CreateAnnouncementRequest) => {
    if (!editingAnnouncementId) {
      return;
    }

    const { category } = request;

    const slugs = categories.map((c: Category) => c.slug);
    let updateMsg = t('editAnnouncementPage.updatedMessage') as string;

    try {
      if (category) {
        const categorySlug = slugify(category, {
          lower: true,
        });

        if (slugs.indexOf(categorySlug) === -1) {
          updateMsg = updateMsg.replace('.', '');
          updateMsg = `${updateMsg} ${t(
            'editAnnouncementPage.updatedMessageWithNewCategory',
          )} ${category}.`;

          await announcementsApi.createCategory({
            title: category,
          });
        }
      }

      await announcementsApi.updateAnnouncement(editingAnnouncementId, request);
      alertApi.post({ message: updateMsg, severity: 'success' });

      setEditingAnnouncementId(null);
      retry();
    } catch (err) {
      alertApi.post({ message: (err as Error).message, severity: 'error' });
    }
  };

  const announcementToEdit = useMemo(() => {
    if (!editingAnnouncementId || !announcements?.results) {
      return null;
    }
    return (
      announcements.results.find(a => a.id === editingAnnouncementId) ?? null
    );
  }, [editingAnnouncementId, announcements?.results]);

  if (loading) {
    return <Progress />;
  }
  if (error) {
    return <ErrorPanel error={error} />;
  }

  const columns: TableColumn<Announcement>[] = [
    {
      title: <Text>{t('admin.announcementsContent.table.title')}</Text>,
      sorting: true,
      field: 'title',
      render: rowData => rowData.title,
    },
    {
      title: <Text>{t('admin.announcementsContent.table.body')}</Text>,
      sorting: true,
      field: 'body',
      render: rowData => rowData.body,
    },
    {
      title: <Text>{t('admin.announcementsContent.table.publisher')}</Text>,
      sorting: true,
      field: 'publisher',
      render: rowData => rowData.publisher,
    },
    {
      title: <Text>{t('admin.announcementsContent.table.onBehalfOf')}</Text>,
      sorting: true,
      field: 'on_behalf_of',
      render: rowData => rowData.on_behalf_of,
    },

    {
      title: <Text>{t('admin.announcementsContent.table.category')}</Text>,
      sorting: true,
      field: 'category',
      render: rowData => rowData.category?.title ?? '',
    },
    {
      title: <Text>{t('admin.announcementsContent.table.tags')}</Text>,
      sorting: true,
      field: 'tags',
      render: rowData => rowData.tags?.map(tag => tag.title).join(', ') || '',
    },
    {
      title: <Text>{t('admin.announcementsContent.table.status')}</Text>,
      sorting: true,
      field: 'active',
      render: rowData =>
        rowData.active ? (
          <StatusOK>{t('admin.announcementsContent.table.active')}</StatusOK>
        ) : (
          <StatusPending>
            {t('admin.announcementsContent.table.inactive')}
          </StatusPending>
        ),
    },
    {
      title: <Text>{t('admin.announcementsContent.table.created_at')}</Text>,
      sorting: true,
      field: 'created_at',
      type: 'date',
      render: rowData =>
        DateTime.fromISO(rowData.created_at).toFormat('M/d/yyyy'),
    },
    {
      title: <Text>{t('admin.announcementsContent.table.start_at')}</Text>,
      sorting: true,
      field: 'start_at',
      type: 'date',
      render: rowData =>
        DateTime.fromISO(rowData.start_at).toFormat('M/d/yyyy'),
    },
    {
      title: <Text>{t('admin.announcementsContent.table.until_date')}</Text>,
      sorting: true,
      field: 'until_date',
      type: 'date',
      render: rowData =>
        rowData?.until_date
          ? DateTime.fromISO(rowData.until_date).toFormat('M/d/yyyy')
          : '-',
    },
    {
      title: <Text>{t('admin.announcementsContent.table.actions')}</Text>,
      render: rowData => {
        return (
          <Flex direction="row">
            <ButtonIcon
              aria-label="preview"
              onPress={() => onTitleClick(rowData)}
              icon={<RiEyeLine size={16} data-testid="preview" />}
              variant="secondary"
            />

            <ButtonIcon
              aria-label="edit"
              isDisabled={
                permissions.update.loading ||
                !permissions.update.allowed ||
                editingAnnouncementId === rowData.id
              }
              onPress={() => onEdit(rowData)}
              icon={<RiEditLine size={16} data-testid="edit-icon" />}
              variant="secondary"
            />

            <ButtonIcon
              aria-label="delete"
              isDisabled={
                permissions.delete.loading || !permissions.delete.allowed
              }
              onPress={() => openDeleteDialog(rowData)}
              icon={<RiDeleteBinLine size={16} data-testid="delete-icon" />}
              variant="secondary"
            />
          </Flex>
        );
      },
    },
  ];

  return (
    <RequirePermission permission={announcementCreatePermission}>
      <Grid.Root columns={{ sm: '12' }}>
        {!editingAnnouncementId && (
          <Grid.Item colSpan={{ sm: '12' }}>
            <Button
              isDisabled={
                permissions.create.loading || !permissions.create.allowed
              }
              variant="primary"
              onClick={() => onCreateButtonClick()}
            >
              {showCreateAnnouncementForm
                ? t('admin.announcementsContent.cancelButton')
                : t('admin.announcementsContent.createButton')}
            </Button>
          </Grid.Item>
        )}

        {showCreateAnnouncementForm && (
          <Grid.Item colSpan={{ sm: '12' }}>
            <AnnouncementForm
              initialData={{ active: !defaultInactive } as Announcement}
              onSubmit={onSubmit}
            />
          </Grid.Item>
        )}

        {editingAnnouncementId && announcementToEdit && (
          <Grid.Item colSpan={{ sm: '12' }}>
            <Box>
              <Flex justify="between" style={{ marginBottom: 16 }}>
                <Text variant="title-small">
                  {t('announcementForm.editAnnouncement')}
                </Text>
                <Button variant="secondary" onClick={onCancelEdit}>
                  {t('admin.announcementsContent.cancelButton')}
                </Button>
              </Flex>
              <AnnouncementForm
                initialData={announcementToEdit}
                onSubmit={onUpdate}
              />
            </Box>
          </Grid.Item>
        )}

        <Grid.Item colSpan={{ sm: '12' }}>
          <Table
            title={t('admin.announcementsContent.announcements')}
            options={{ pageSize: 20, search: true }}
            columns={columns}
            data={announcements?.results ?? []}
            emptyContent={
              <Text style={{ padding: 2, textAlign: 'center' }}>
                {t('admin.announcementsContent.noAnnouncementsFound')}
              </Text>
            }
          />

          <DeleteDialog
            isOpen={isDeleteDialogOpen}
            onCancel={onCancelDelete}
            onConfirm={onConfirmDelete}
          />
        </Grid.Item>
      </Grid.Root>
    </RequirePermission>
  );
};
