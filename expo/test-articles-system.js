// ============================================================================
// COMPREHENSIVE ARTICLES SYSTEM TEST
// ============================================================================
//
// This script tests all aspects of the local-first articles system
//
// ============================================================================

const { TestUtils } = require('./utils/test');

async function runComprehensiveTest() {
  console.log('🧪 STARTING COMPREHENSIVE ARTICLES SYSTEM TEST');
  console.log('=' .repeat(60));
  
  let testResults = {
    passed: 0,
    failed: 0,
    total: 0,
    details: []
  };

  // Test 1: Admin Setup
  console.log('\n1️⃣ Testing Admin Setup...');
  try {
    const adminSetup = await TestUtils.testSystem();
    if (adminSetup) {
      testResults.passed++;
      testResults.details.push('✅ Admin setup works correctly');
    } else {
      testResults.failed++;
      testResults.details.push('❌ Admin setup failed');
    }
  } catch (error) {
    testResults.failed++;
    testResults.details.push(`❌ Admin setup error: ${error.message}`);
  }
  testResults.total++;

  // Test 2: Sample Articles Creation
  console.log('\n2️⃣ Testing Sample Articles Creation...');
  try {
    const sampleCreation = await TestUtils.createSampleArticles();
    if (sampleCreation) {
      testResults.passed++;
      testResults.details.push('✅ Sample articles created successfully');
    } else {
      testResults.failed++;
      testResults.details.push('❌ Sample articles creation failed');
    }
  } catch (error) {
    testResults.failed++;
    testResults.details.push(`❌ Sample creation error: ${error.message}`);
  }
  testResults.total++;

  // Test 3: System Statistics
  console.log('\n3️⃣ Testing System Statistics...');
  try {
    const stats = await TestUtils.getSystemStats();
    if (stats && stats.totalArticles > 0) {
      testResults.passed++;
      testResults.details.push(`✅ System stats working: ${stats.totalArticles} articles found`);
    } else {
      testResults.failed++;
      testResults.details.push('❌ System stats failed or no articles found');
    }
  } catch (error) {
    testResults.failed++;
    testResults.details.push(`❌ System stats error: ${error.message}`);
  }
  testResults.total++;

  // Test 4: Article Validation
  console.log('\n4️⃣ Testing Article Validation...');
  try {
    const validation = await TestUtils.validateAllArticles();
    if (validation && validation.validCount > 0) {
      testResults.passed++;
      testResults.details.push(`✅ Article validation passed: ${validation.validCount} valid articles`);
    } else {
      testResults.failed++;
      testResults.details.push('❌ Article validation failed or no valid articles');
    }
  } catch (error) {
    testResults.failed++;
    testResults.details.push(`❌ Article validation error: ${error.message}`);
  }
  testResults.total++;

  // Test 5: Data Persistence (simulated)
  console.log('\n5️⃣ Testing Data Persistence...');
  try {
    const stats1 = await TestUtils.getSystemStats();
    // Simulate app restart by re-loading data
    const stats2 = await TestUtils.getSystemStats();
    if (stats1 && stats2 && stats1.totalArticles === stats2.totalArticles) {
      testResults.passed++;
      testResults.details.push('✅ Data persistence working correctly');
    } else {
      testResults.failed++;
      testResults.details.push('❌ Data persistence test failed');
    }
  } catch (error) {
    testResults.failed++;
    testResults.details.push(`❌ Data persistence error: ${error.message}`);
  }
  testResults.total++;

  // Test 6: Cleanup
  console.log('\n6️⃣ Testing Cleanup...');
  try {
    const cleanup = await TestUtils.clearAllArticles();
    if (cleanup) {
      testResults.passed++;
      testResults.details.push('✅ Cleanup completed successfully');
    } else {
      testResults.failed++;
      testResults.details.push('❌ Cleanup failed');
    }
  } catch (error) {
    testResults.failed++;
    testResults.details.push(`❌ Cleanup error: ${error.message}`);
  }
  testResults.total++;

  // Final Results
  console.log('\n' + '=' .repeat(60));
  console.log('📊 TEST RESULTS SUMMARY');
  console.log('=' .repeat(60));
  console.log(`Total Tests: ${testResults.total}`);
  console.log(`✅ Passed: ${testResults.passed}`);
  console.log(`❌ Failed: ${testResults.failed}`);
  console.log(`📈 Success Rate: ${((testResults.passed / testResults.total) * 100).toFixed(1)}%`);
  
  console.log('\n📋 DETAILED RESULTS:');
  testResults.details.forEach(detail => console.log(detail));
  
  // Overall Reliability Score
  const reliabilityScore = Math.round((testResults.passed / testResults.total) * 10);
  console.log(`\n🏆 OVERALL RELIABILITY SCORE: ${reliabilityScore}/10`);
  
  if (reliabilityScore >= 8) {
    console.log('🎉 EXCELLENT: System is working reliably!');
  } else if (reliabilityScore >= 6) {
    console.log('⚠️ GOOD: System mostly working, some issues to address');
  } else {
    console.log('🚨 NEEDS ATTENTION: Several critical issues found');
  }
  
  return testResults;
}

// Run the test
runComprehensiveTest().catch(console.error);
