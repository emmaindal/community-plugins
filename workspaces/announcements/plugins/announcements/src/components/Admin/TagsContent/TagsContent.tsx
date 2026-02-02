/*
 * Copyright 2025 The Backstage Authors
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
import { useState } from 'react';
import {
  ErrorPanel,
  Progress,
  Table,
  TableColumn,
} from '@backstage/core-components';
import {
  CreateTagRequest,
  announcementsApiRef,
  useAnnouncementsTranslation,
  useTags,
  useAnnouncementsPermissions,
} from '@backstage-community/plugin-announcements-react';
import {
  announcementCreatePermission,
  Tag,
} from '@backstage-community/plugin-announcements-common';
import { useApi, alertApiRef } from '@backstage/core-plugin-api';
import { RequirePermission } from '@backstage/plugin-permission-react';
import { ResponseError } from '@backstage/errors';
import { Button, Grid, ButtonIcon, Text } from '@backstage/ui';
import { RiDeleteBinLine } from '@remixicon/react';

import { useDeleteDialogState, DeleteDialog, TitleForm } from '../shared';

export const TagsContent = () => {
  const [showNewTagForm, setShowNewTagForm] = useState(false);
  const { tags, loading, error, retry: refresh } = useTags();
  const announcementsApi = useApi(announcementsApiRef);
  const alertApi = useApi(alertApiRef);
  const { t } = useAnnouncementsTranslation();

  const {
    isOpen: isDeleteDialogOpen,
    open: openDeleteDialog,
    close: closeDeleteDialog,
    item: tagToDelete,
  } = useDeleteDialogState<Tag>();

  const permissions = useAnnouncementsPermissions();

  const translationKeys = {
    new: t('tagsForm.newTag'),
    edit: t('tagsForm.editTag'),
    titleLabel: t('tagsForm.titleLabel'),
    submit: t('tagsForm.submit'),
  };

  const onSubmit = async (request: CreateTagRequest) => {
    const { title } = request;

    try {
      await announcementsApi.createTag({
        title,
      });

      alertApi.post({
        message: `${title} ${t('admin.tagsContent.createdMessage')}`,
        severity: 'success',
      });

      refresh();
    } catch (err: any) {
      if (err.response?.status === 409) {
        alertApi.post({
          message: t('admin.tagsContent.errors.alreadyExists'),
          severity: 'error',
        });
      } else {
        alertApi.post({
          message: (err as Error).message,
          severity: 'error',
        });
      }
    }
  };

  const onCreateButtonClick = () => {
    setShowNewTagForm(!showNewTagForm);
  };

  const onCancelDelete = () => {
    closeDeleteDialog();
  };

  const onConfirmDelete = async () => {
    closeDeleteDialog();

    try {
      await announcementsApi.deleteTag(tagToDelete!.slug);

      alertApi.post({
        message: t('admin.tagsContent.table.tagDeleted'),
        severity: 'success',
      });
    } catch (err) {
      alertApi.post({
        message: (err as ResponseError).body.error.message,
        severity: 'error',
      });
    }

    refresh();
  };

  if (loading) {
    return <Progress />;
  }
  if (error) {
    return <ErrorPanel error={error} />;
  }

  const columns: TableColumn<Tag>[] = [
    {
      title: <Text>{t('admin.tagsContent.table.title')}</Text>,
      sorting: true,
      field: 'title',
      render: rowData => rowData.title,
    },
    {
      title: <Text>{t('admin.tagsContent.table.slug')}</Text>,
      sorting: true,
      field: 'slug',
      render: rowData => rowData.slug,
    },
    {
      title: <Text>{t('admin.tagsContent.table.actions')}</Text>,
      render: rowData => {
        return (
          <ButtonIcon
            aria-label="delete"
            isDisabled={
              permissions.delete.loading || !permissions.delete.allowed
            }
            onPress={() => openDeleteDialog(rowData)}
            icon={<RiDeleteBinLine size={16} data-testid="delete-icon" />}
            variant="secondary"
          />
        );
      },
    },
  ];

  return (
    <RequirePermission permission={announcementCreatePermission}>
      <Grid.Root columns={{ sm: '12' }}>
        <Grid.Item colSpan={{ sm: '12' }}>
          <Button
            isDisabled={
              permissions.create.loading || !permissions.create.allowed
            }
            variant="primary"
            onClick={() => onCreateButtonClick()}
          >
            {showNewTagForm
              ? t('admin.tagsContent.cancelButton')
              : t('admin.tagsContent.createButton')}
          </Button>
        </Grid.Item>

        {showNewTagForm && (
          <Grid.Item colSpan={{ sm: '12' }}>
            <TitleForm<Tag>
              translationKeys={translationKeys}
              onSubmit={onSubmit}
              testIds={{
                form: 'tag-form',
                input: 'tag-title-input',
                button: 'tag-submit-button',
              }}
            />
          </Grid.Item>
        )}

        <Grid.Item colSpan={{ sm: '12' }}>
          <Table
            title="Tags"
            options={{ pageSize: 20, search: true }}
            columns={columns}
            data={tags ?? []}
            emptyContent={
              <Text style={{ padding: 2, textAlign: 'center' }}>
                {t('admin.tagsContent.table.noTagsFound')}
              </Text>
            }
          />
        </Grid.Item>

        <DeleteDialog
          isOpen={isDeleteDialogOpen}
          onCancel={onCancelDelete}
          onConfirm={onConfirmDelete}
        />
      </Grid.Root>
    </RequirePermission>
  );
};
