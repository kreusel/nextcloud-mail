<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Mail\Tests\Unit\Service\Search;

use ChristophWurst\Nextcloud\Testing\TestCase;
use OCA\Mail\Service\Search\FilterStringParser;

class FilterStringParserTest extends TestCase {
	private FilterStringParser $parser;

	protected function setUp(): void {
		parent::setUp();

		$this->parser = new FilterStringParser();
	}

	public function testEmptyFilterReturnsEmptyQuery(): void {
		$query = $this->parser->parse('');

		$this->assertEmpty($query->getSubjects());
		$this->assertEmpty($query->getBodies());
		$this->assertEmpty($query->getFrom());
	}

	public function testNullFilterReturnsEmptyQuery(): void {
		$query = $this->parser->parse(null);

		$this->assertEmpty($query->getSubjects());
	}

	public function testBareWordIsMatchedAgainstSubjectAndBody(): void {
		// A bare word, e.g. from Nextcloud's global "Unified search" bar,
		// used to be silently dropped, making the query match every message
		// instead of the search term.
		$query = $this->parser->parse('invoice');

		$this->assertSame(['invoice'], $query->getSubjects());
		$this->assertSame(['invoice'], $query->getBodies());
		$this->assertSame('anyof', $query->getMatch());
	}

	public function testBareWordDoesNotMatchFromOrTo(): void {
		// MessageMapper::findIdsGloballyByQuery() matches from/to against the
		// exact recipient address and always requires all of them, so a bare
		// word must not end up there or global search would match nothing.
		$query = $this->parser->parse('invoice');

		$this->assertEmpty($query->getFrom());
		$this->assertEmpty($query->getTo());
	}

	public function testMultipleBareWordsAreAllMatched(): void {
		$query = $this->parser->parse('foo bar');

		$this->assertSame(['foo', 'bar'], $query->getSubjects());
		$this->assertSame(['foo', 'bar'], $query->getBodies());
		$this->assertSame('anyof', $query->getMatch());
	}
}
