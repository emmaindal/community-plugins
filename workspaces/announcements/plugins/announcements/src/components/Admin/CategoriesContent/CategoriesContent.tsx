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
import { useState } from 'react';
import {
  ErrorPanel,
  Progress,
  Table,
  TableColumn,
} from '@backstage/core-components';
import {
  CreateCategoryRequest,
  announcementsApiRef,
  useAnnouncementsTranslation,
  useCategories,
  useAnnouncementsPermissions,
} from '@backstage-community/plugin-announcements-react';
import {
  announcementCreatePermission,
  Category,
} from '@backstage-community/plugin-announcements-common';
import { useApi, alertApiRef } from '@backstage/core-plugin-api';
import { RequirePermission } from '@backstage/plugin-permission-react';
import { ResponseError } from '@backstage/errors';
import { Button, Grid, ButtonIcon, Text } from '@backstage/ui';
import { RiDeleteBinLine } from '@remixicon/react';

import { useDeleteDialogState, DeleteDialog, TitleForm } from '../shared';

export const CategoriesContent = () => {
  const [showNewCategoryForm, setShowNewCategoryForm] = useState(false);
  const { categories, loading, error, retry: refresh } = useCategories();
  const announcementsApi = useApi(announcementsApiRef);
  const alertApi = useApi(alertApiRef);
  const { t } = useAnnouncementsTranslation();

  const {
    isOpen: isDeleteDialogOpen,
    open: openDeleteDialog,
    close: closeDeleteDialog,
    item: categoryToDelete,
  } = useDeleteDialogState<Category>();

  const permissions = useAnnouncementsPermissions();

  const translationKeys = {
    new: t('categoriesForm.newCategory'),
    edit: t('categoriesForm.editCategory'),
    titleLabel: t('categoriesForm.titleLabel'),
    submit: t('categoriesForm.submit'),
  };

  const onSubmit = async (request: CreateCategoryRequest) => {
    const { title } = request;

    try {
      await announcementsApi.createCategory({
        title,
      });

      alertApi.post({
        message: `${title} ${t('admin.categoriesContent.createdMessage')}`,
        severity: 'success',
      });

      refresh();
    } catch (err) {
      alertApi.post({ message: (err as Error).message, severity: 'error' });
    }
  };

  const onCreateButtonClick = () => {
    setShowNewCategoryForm(!showNewCategoryForm);
  };

  const onCancelDelete = () => {
    closeDeleteDialog();
  };

  const onConfirmDelete = async () => {
    closeDeleteDialog();

    try {
      await announcementsApi.deleteCategory(categoryToDelete!.slug);

      alertApi.post({
        message: t('admin.categoriesContent.table.categoryDeleted'),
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

  const columns: TableColumn<Category>[] = [
    {
      title: <Text>{t('admin.categoriesContent.table.title')}</Text>,
      sorting: true,
      field: 'title',
      render: rowData => rowData.title,
    },
    {
      title: <Text>{t('admin.categoriesContent.table.slug')}</Text>,
      sorting: true,
      field: 'slug',
      render: rowData => rowData.slug,
    },
    {
      title: <Text>{t('admin.categoriesContent.table.actions')}</Text>,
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
            {showNewCategoryForm
              ? t('admin.categoriesContent.cancelButton')
              : t('admin.categoriesContent.createButton')}
          </Button>
        </Grid.Item>

        {showNewCategoryForm && (
          <Grid.Item colSpan={{ sm: '12' }}>
            <TitleForm<Category>
              translationKeys={translationKeys}
              onSubmit={onSubmit}
            />
          </Grid.Item>
        )}

        <Grid.Item colSpan={{ sm: '12' }}>
          <Table
            title="Categories"
            options={{ pageSize: 20, search: true }}
            columns={columns}
            data={categories ?? []}
            emptyContent={
              <Text style={{ padding: 2, textAlign: 'center' }}>
                {t('admin.categoriesContent.table.noCategoriesFound')}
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
