'use client';
import * as React from 'react';
import { useLazyQuery } from '@apollo/client/react';
import {
  Browser,
  BrowserMode,
  BrowserNode,
  BrowserProps,
  FileSize,
  isDirectoryNode,
  isFileNode,
} from '@lotta-schule/hubert';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { FileModel, DirectoryModel } from '#/model';
import { File, User } from '#/util/model';
import { useCurrentUser } from '#/util/user/useCurrentUser';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFolderOpen } from '@fortawesome/free-regular-svg-icons';
import { faFolder } from '@fortawesome/free-solid-svg-icons';
import {
  useCreateDirectory,
  useDeleteNode,
  useMoveNode,
  useRenameNode,
  useSearchNodes,
  useUploadNode,
} from './action';
import {
  BrowserDirectoryData,
  BrowserFileData,
  makeBrowserNodes,
} from './makeBrowserNodes';
import { RenderNodeList } from './RenderNodeList';
import { FileUsageOverview } from './FileUsageOverview';

import { GetDirectoriesAndFilesQuery } from './_graphql/GetDirectoriesAndFiles';

declare module '@lotta-schule/hubert' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  export interface DefaultFileMetadata extends BrowserFileData {}
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  export interface DefaultDirectoryMetadata extends BrowserDirectoryData {}
}

export type UserBrowserProps = {
  style?: React.CSSProperties;
  multiple?: boolean;
  isNodeDisabled?: (node: BrowserNode) => boolean;
  // Public API still typed FileModel[] for backwards compatibility with SelectFile* consumers.
  // Cast happens inside the callback; runtime shape is identical (BrowserFileData ≈ FileModel).
  onSelect?: (file: FileModel[]) => void;
};

export const UserBrowser = React.memo(
  ({ style, multiple, isNodeDisabled, onSelect }: UserBrowserProps) => {
    const currentUser = useCurrentUser();
    const { t } = useTranslation();

    const createDirectory = useCreateDirectory();
    const renameNode = useRenameNode();
    const moveNode = useMoveNode();
    const deleteNode = useDeleteNode();
    const uploadNode = useUploadNode();
    const searchNodes = useSearchNodes();

    const [fetchDirectoriesAndFiles] = useLazyQuery(
      GetDirectoriesAndFilesQuery,
      // Apollo v4 dropped per-exec `fetchPolicy`; the mutation `update` handlers keep
      // this query's cache in sync, so cache-first reflects writes without a refetch.
      // No filter arg here — onRequestChildNodes needs all children for the tree walk.
      { fetchPolicy: 'cache-first' }
    );
    const onRequestChildNodes: BrowserProps['onRequestChildNodes'] =
      React.useCallback(
        async (node) => {
          try {
            const result = await fetchDirectoriesAndFiles({
              variables: { parentDirectoryId: node?.id ?? null },
            });

            return makeBrowserNodes(result.data) ?? [];
          } catch (error: unknown) {
            if (
              typeof error === 'object' &&
              error !== null &&
              'code' in error &&
              error.code === DOMException.ABORT_ERR
            ) {
              console.warn('file fetching aborted');
              return [];
            }
            throw error;
          }
        },
        [fetchDirectoriesAndFiles]
      );

    const canEdit: BrowserProps['canEdit'] = React.useMemo(
      () => (nodePath) => {
        const node = nodePath?.at(-1);

        if (isDirectoryNode(node)) {
          // Cast: BrowserDirectoryData → DirectoryModel boundary; only .user.id is accessed
          return (
            File.canEditDirectory(
              node.meta as unknown as DirectoryModel,
              currentUser
            ) || false
          );
        } else if (isFileNode(node)) {
          const parent = nodePath.at(-2) as BrowserNode<'directory'> | null;
          if (!parent) {
            return User.isAdmin(currentUser);
          }
          return (
            File.canEditDirectory(
              parent.meta as unknown as DirectoryModel,
              currentUser
            ) || false
          );
        }
        return User.isAdmin(currentUser);
      },
      [currentUser]
    );

    const getDownloadUrl = React.useCallback<
      Exclude<BrowserProps['getDownloadUrl'], undefined>
    >((node) => {
      if (isFileNode(node)) {
        // Cast: BrowserFileData → Pick<FileModel, '__typename'|'id'|'formats'> boundary
        return File.getRemoteUrl(node.meta as unknown as FileModel, 'original');
      }
      return null;
    }, []);

    const getPreviewUrl = React.useCallback((node: BrowserNode) => {
      if (isFileNode(node)) {
        const formatName = devicePixelRatio < 2 ? 'PREVIEW_200' : 'PREVIEW_400';
        return (
          node.meta.formats.find((f) => f.name === formatName)?.url ?? null
        );
      }
    }, []);

    const getMetadata = React.useCallback(
      (node: BrowserNode) => {
        let result = {
          [t('uploaded')]: format(new Date(node.meta.insertedAt || ''), 'Pp', {
            locale: de,
          }),
        };

        if (isFileNode(node)) {
          result = {
            ...result,
            [t('filesize')]: new FileSize(node.meta.filesize || 0).humanize(),
            [t('type')]: node.meta.mimeType,
            [t('formats')]:
              node.meta.formats?.filter(
                (f) => f.availability.status === 'READY'
              ).length ?? 0,
            [t('pages')]: node.meta.metadata?.pages,
            [t('duration')]:
              node.meta.metadata?.duration &&
              Math.floor(node.meta.metadata.duration) + 's',
            [t('usage')]: (
              <FileUsageOverview file={node.meta as unknown as FileModel} />
            ),
          };
        } else if (isDirectoryNode(node)) {
          result = {
            ...result,
            [t('visibility')]: node.meta.user === null ? t('public') : '',
          };
        }

        return Object.fromEntries(
          Object.entries(result).filter(
            ([, value]) => typeof value === 'number' || !!value
          )
        );
      },
      [t]
    );

    const mode: BrowserMode = React.useMemo(() => {
      if (onSelect) {
        return multiple ? 'select-multiple' : 'select';
      }
      return 'view-and-edit';
    }, [onSelect, multiple]);

    return (
      <Browser
        onSelect={React.useCallback(
          (nodes: BrowserNode[]) => {
            // Cast BrowserFileData → FileModel at the public onSelect boundary
            onSelect?.(
              nodes
                .filter(isFileNode)
                .map((n) => n.meta as unknown as FileModel)
            );
          },
          [onSelect]
        )}
        onRequestChildNodes={onRequestChildNodes}
        renderNodeList={RenderNodeList}
        getPreviewUrl={getPreviewUrl}
        getMetadata={getMetadata}
        canEdit={canEdit}
        isNodeDisabled={isNodeDisabled}
        mode={mode}
        style={style}
        createDirectory={createDirectory}
        renameNode={renameNode}
        moveNode={moveNode}
        deleteNode={deleteNode}
        uploadNode={uploadNode}
        searchNodes={searchNodes}
        getDownloadUrl={getDownloadUrl}
        onRequestNodeIcon={(node, { isOpen, isPreview }) => {
          if (isDirectoryNode(node) && node.meta.user === null) {
            const style = {
              opacity: 0.5,
              fontSize: isPreview ? undefined : '1.5em',
              width: isPreview ? undefined : '1em',
              height: isPreview ? undefined : '1em',
            };
            if (isOpen) {
              return <FontAwesomeIcon icon={faFolderOpen} style={style} />;
            }
            return <FontAwesomeIcon icon={faFolder} style={style} />;
          }
        }}
      />
    );
  }
);
UserBrowser.displayName = 'UserBrowser';
