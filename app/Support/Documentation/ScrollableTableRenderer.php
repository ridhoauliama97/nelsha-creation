<?php

namespace App\Support\Documentation;

use League\CommonMark\Extension\Table\Table;
use League\CommonMark\Node\Node;
use League\CommonMark\Renderer\ChildNodeRendererInterface;
use League\CommonMark\Renderer\NodeRendererInterface;
use League\CommonMark\Util\HtmlElement;
use League\CommonMark\Xml\XmlNodeRendererInterface;

/**
 * Wraps every markdown table in a scroll container.
 *
 * The stock renderer emits a bare <table>, and several docs carry three- and
 * four-column tables that are wider than a phone viewport. Without a wrapper the
 * only ways out are letting the table break the layout or clipping it, so the
 * scroll box goes in the document instead.
 *
 * tabindex="0" is not optional decoration: a scrollable region that cannot be
 * focused cannot be scrolled by keyboard, so the horizontal scrollbar would be
 * unreachable without a mouse.
 *
 * The wrapper carries a stable class rather than Tailwind utilities so the
 * styling stays in the one PROSE string in DocsArticle — this class should not
 * have to know what the frontend framework is.
 */
class ScrollableTableRenderer implements NodeRendererInterface, XmlNodeRendererInterface
{
    public function render(Node $node, ChildNodeRendererInterface $childRenderer): \Stringable
    {
        Table::assertInstanceOf($node);

        $separator = $childRenderer->getInnerSeparator();
        $children = $childRenderer->renderNodes($node->children());

        $table = new HtmlElement('table', $node->data->get('attributes'), $separator.\trim($children).$separator);

        return new HtmlElement('div', ['class' => 'docs-table-scroll', 'tabindex' => '0'], (string) $table);
    }

    public function getXmlTagName(Node $node): string
    {
        return 'table';
    }

    public function getXmlAttributes(Node $node): array
    {
        return [];
    }
}
