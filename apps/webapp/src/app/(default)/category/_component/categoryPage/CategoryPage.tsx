import * as React from 'react';
import { WidgetsList } from '../widgetsList/WidgetsList';
import { ArticlePreview } from '#/article/preview';
import { ResultOf } from '#/api/graphql';
import { Header, Main, Sidebar } from '#/layout';
import { MoreArticlesLoader } from './MoreArticlesLoader';
import { CategoryModel } from '#/model';
import { GET_ARTICLES_QUERY } from './_graphql/GET_ARTICLES_QUERY';
import clsx from 'clsx';

import styles from './CategoryPage.module.scss';

export const PREFETCH_COUNT = 10;

export type CategoryPageProps = {
  initialArticles: ResultOf<typeof GET_ARTICLES_QUERY>['articles'];
  category: CategoryModel;
};

export const CategoryPage = React.memo(
  ({ category, initialArticles }: CategoryPageProps) => {
    const layoutName = category?.layoutName ?? 'standard';
    const twoColumnsLayout = layoutName === '2-columns';
    const useCards = layoutName !== 'densed';
    const articles =
      initialArticles?.filter((article) => article !== null) ?? [];
    // (the date of the last article in the server's order, from which on more are loaded)
    const lastArticleDate = articles.at(-1)?.updatedAt;
    // pinned articles come first, except on the homepage
    const sortedArticles = category.isHomepage
      ? articles
      : [...articles].sort(
          (a1, a2) => Number(a2.isPinnedToTop) - Number(a1.isPinnedToTop)
        );

    return (
      <>
        <Main>
          <Header bannerImage={category.bannerImageFile || undefined}>
            <h2 data-testid="title">{category.title}</h2>
          </Header>
          <div
            className={clsx(styles.articles, {
              [styles.cards]: useCards,
              [styles['two-columns']]: twoColumnsLayout,
            })}
          >
            {sortedArticles.map((article, index) => {
              // the first article is the teaser, as long as there are enough others around it
              const isHero =
                useCards && index === 0 && sortedArticles.length > 2;
              return (
                <div
                  className={clsx(styles.gridItem, {
                    [styles.hero]: isHero,
                  })}
                  key={article.id}
                >
                  <ArticlePreview
                    article={article}
                    limitedHeight
                    layout={useCards ? 'card' : 'densed'}
                    isHero={isHero}
                    loadImageEagerly
                  />
                </div>
              );
            })}
            {articles.length >= PREFETCH_COUNT && lastArticleDate && (
              <React.Suspense fallback={null}>
                <MoreArticlesLoader
                  categoryId={category.id}
                  layout={layoutName}
                  lastArticleDate={lastArticleDate}
                />
              </React.Suspense>
            )}
          </div>
        </Main>
        <React.Suspense
          fallback={<Sidebar isEmpty={!category.widgets?.length} />}
        >
          <Sidebar isEmpty={!category.widgets?.length}>
            {!!category.widgets?.length && (
              <WidgetsList categoryId={category.id} />
            )}
          </Sidebar>
        </React.Suspense>
      </>
    );
  }
);
CategoryPage.displayName = 'CategoryPage';
