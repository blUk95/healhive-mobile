#!/usr/bin/env node

/**
 * Test script to debug interlink functionality
 * 
 * This script helps debug the interlink issue by:
 * 1. Checking if articles are being loaded correctly
 * 2. Verifying article ID formats
 * 3. Testing link parsing logic
 */

const fs = require('fs');
const path = require('path');

// Mock the getPublishedArticles function for testing
async function mockGetPublishedArticles() {
  // This would normally load from your data source
  // For testing, we'll use sample data
  return [
    {
      id: '1760634434667',
      numericId: '7',
      title: 'Surgery Day: What Really Happens',
      published: true
    },
    {
      id: '1761318415625',
      numericId: '8',
      title: 'Beat the Swelling After ACL Surgery',
      published: true
    }
  ];
}

// Test link parsing logic
function testLinkParsing() {
  console.log('🧪 Testing link parsing logic...');
  
  const testHTML = `
    <p>Focus on foods <a href="app://article/1761318415625" target="_blank" style="color: rgb(98, 41, 255);">Beat the Swelling After ACL Surgery</a> that aid recovery</p>
  `;
  
  const linkRegex = /<a[^>]*href\s*=\s*["']([^"']+)["'][^>]*>(.*?)<\/a>/gi;
  let linkMatch;
  const linkMatches = [];
  
  while ((linkMatch = linkRegex.exec(testHTML)) !== null) {
    linkMatches.push({
      href: linkMatch[1],
      content: linkMatch[2]
    });
  }
  
  console.log('✅ Found links:', linkMatches);
  return linkMatches;
}

// Test article matching logic
async function testArticleMatching() {
  console.log('🧪 Testing article matching logic...');
  
  const articles = await mockGetPublishedArticles();
  const testArticleId = '1761318415625';
  
  console.log('📋 Available articles:', articles.map(a => ({ id: a.id, numericId: a.numericId, title: a.title })));
  console.log('🎯 Looking for article ID:', testArticleId);
  
  // Try multiple matching strategies
  let targetArticle = articles.find(article => article.id === testArticleId);
  
  if (!targetArticle) {
    targetArticle = articles.find(article => article.numericId === testArticleId);
    console.log('🔍 Trying numericId match...');
  }
  
  if (!targetArticle) {
    targetArticle = articles.find(article => String(article.id) === String(testArticleId));
    console.log('🔍 Trying string comparison match...');
  }
  
  if (targetArticle) {
    console.log('✅ Found target article:', targetArticle.title);
  } else {
    console.log('❌ Article not found');
  }
  
  return targetArticle;
}

// Main test function
async function runTests() {
  console.log('🚀 Starting interlink functionality tests...\n');
  
  try {
    // Test 1: Link parsing
    const links = testLinkParsing();
    console.log('');
    
    // Test 2: Article matching
    const article = await testArticleMatching();
    console.log('');
    
    // Test 3: Check if the issue might be with ID format
    console.log('🧪 Testing ID format compatibility...');
    const testIds = ['1761318415625', '7', 1761318415625, '7'];
    const articles = await mockGetPublishedArticles();
    
    testIds.forEach(testId => {
      const found = articles.find(a => 
        a.id === testId || 
        a.numericId === testId || 
        String(a.id) === String(testId) ||
        String(a.numericId) === String(testId)
      );
      console.log(`ID "${testId}" (${typeof testId}): ${found ? '✅ Found' : '❌ Not found'}`);
    });
    
    console.log('\n🎉 Tests completed!');
    
    // Summary
    console.log('\n📊 Summary:');
    console.log(`- Links parsed: ${links.length}`);
    console.log(`- Article found: ${article ? 'Yes' : 'No'}`);
    
    if (!article) {
      console.log('\n💡 Possible issues:');
      console.log('1. Article ID format mismatch');
      console.log('2. Article not published');
      console.log('3. Article not loaded in mobile app');
      console.log('4. Timing issue (article not loaded when link is clicked)');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the tests
runTests();
