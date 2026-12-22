google.charts.load("current", {packages:["corechart", "bar", "controls"]});

var app = angular.module("MogShareApp", ["angularMoment"]);
app.controller("MogShareController", ["$scope", "$http", "$interval", "moment", function( $scope, $http, $interval, moment ) {



function iosYearWeek(timestamp) {
	// ISO 8601 rule that a week belongs to the year containing its Thursday
	const d = new Date(timestamp * 1000);
	const day = d.getUTCDay() || 7;
	d.setUTCDate(d.getUTCDate() + 4 - day);

	const year = d.getUTCFullYear();
	const week = Math.floor((d - Date.UTC(year, 0, 1)) / 604800000) + 1;

	return [year, week];
}

$scope.drawRatingDistribution = function() {
	var dataList = Object.entries($scope.bandCounts)
		.sort(([a], [b]) => a.localeCompare(b));
	dataList.unshift(["Rating", "Count"]);
	var data = google.visualization.arrayToDataTable(dataList);
	var view = new google.visualization.DataView(data);

	const chart_element = document.getElementById("chart_dist");

	var options = {
		width: chart_element.offsetWidth,
		height: chart_element.offsetHeight,
		bar: {groupWidth: "90%"},
		legend: { position: "none" },
	};

	var chart = new google.visualization.ColumnChart(chart_element);
	chart.draw(view, options);
};
$scope.drawWeeklyScans = function() {
	// want ["Week", "2026", "2027",...]
	//      ["W42", 5, 10,...]
	// weeklyScans = ["42"]["2026"]5
	//               ["42"]["2027"]10
	const years = Object.keys($scope.yearlyScans).sort();

	var dataList = Object.keys($scope.weeklyScans)
		.sort((a, b) => a - b)
		.map(week => [
			`W${week}`,
			...years.map(year => $scope.weeklyScans[week][year] ?? 0)
		]);
	dataList.unshift(["Week", ...years]);
	var data = google.visualization.arrayToDataTable(dataList);
	var view = new google.visualization.DataView(data);

	const chart_element = document.getElementById("chart_weekscans");

	var options = {
		width: chart_element.offsetWidth,
		height: chart_element.offsetHeight,
		bar: {groupWidth: "90%"},
		legend: { position: "none" },
	};

	var chart = new google.visualization.ColumnChart(chart_element);
	chart.draw(view, options);
};
////////////////
$scope.drawBestThemes = function() {
	var dataList = $scope.bestThemes.map(theme => [`${theme.name} (${theme.n})`, theme.avgRank]);
	dataList.unshift(["Theme", "Average Rank"]);
	var data = google.visualization.arrayToDataTable(dataList);
	var view = new google.visualization.DataView(data);

	const chart_element = document.getElementById("chart_highest_rated_themes");

	var options = {
		width: chart_element.offsetWidth,
		height: chart_element.offsetHeight,
		bar: {groupWidth: "90%"},
		legend: { position: "none" },
	};

	var chart = new google.visualization.BarChart(chart_element);
	chart.draw(view, options);
};
$scope.drawWorstThemes = function() {
	var dataList = $scope.worstThemes.map(theme => [`${theme.name} (${theme.n})`, theme.avgRank]);
	dataList.unshift(["Theme", "Average Rank"]);
	var data = google.visualization.arrayToDataTable(dataList);
	var view = new google.visualization.DataView(data);

	const chart_element = document.getElementById("chart_lowest_rated_themes");

	var options = {
		width: chart_element.offsetWidth,
		height: chart_element.offsetHeight,
		bar: {groupWidth: "90%"},
		legend: { position: "none" },
	};

	var chart = new google.visualization.BarChart(chart_element);
	chart.draw(view, options);
};
function themeOf(name) {
	var parts = name.split(' ');
	return parts.length < 2 ? parts[0] : parts[0] + ' ' + parts[1];
}
function skip(name) {
	return name.indexOf('Hidden ') === 0 || name.indexOf('Illusion') === 0;
}

$scope.loadData = function() {
	$http.get('MogShare.json?date='+Date.now())
		.then( function( response ) {
			$scope.mogs = response.data.MogShare;
			$scope.dataLoadedAt = new Date();
			$scope.dataLastModified = new Date(response.headers("last-modified"));

			$scope.setsRated = Object.keys($scope.mogs).length;
			$scope.votesCast = 0;
			var ratingSum = 0;
			var BAND = 50;
			$scope.bandCounts = {};
			$scope.weeklyScans = {};
			$scope.yearlyScans = {};

			var setsByTheme = {};

			angular.forEach( $scope.mogs, function( item, key ) {
				$scope.votesCast += item.eloData.comparisons;
				ratingSum += item.eloData.rating;
				var band = Math.floor(item.eloData.rating / BAND) * BAND;
				$scope.bandCounts[band] = ($scope.bandCounts[band] || 0) + 1;

				var [year, week]= iosYearWeek(item.lastScan);
				$scope.weeklyScans[week] = ($scope.weeklyScans[week] || {});
				$scope.weeklyScans[week][year] = ($scope.weeklyScans[week][year] || 0) + 1;
				$scope.yearlyScans[year] = ($scope.yearlyScans[year] || 0) + 1;

				// set data
				var seen = {};
				item.itemNames.forEach( function( name ) {
					if (!skip(name)) seen[themeOf(name)] = true;
				});
				Object.keys(seen).forEach( function( theme ) {
					(setsByTheme[theme] = setsByTheme[theme] || []).push(item.eloData.rating);
				});

			});
			$scope.votesCast /= 2;
			$scope.meanRating = ratingSum / $scope.setsRated;

			$scope.drawRatingDistribution();
			$scope.drawWeeklyScans();

			var MIN_SETS = 12, TOP_N = 8;

			var themeList = Object.keys(setsByTheme)
				.filter(function( theme ) { return setsByTheme[theme].length >= MIN_SETS; })
				.map(function( theme ) {
					var rankList = setsByTheme[theme];
					return {
						name: theme.replace("'s", '\u2019s'),
						n: rankList.length,
						avgRank: rankList.reduce(function( a, b  ) { return a + b; }, 0) / rankList.length
					};
				})
				.sort(function( a, b ) { return b.avgRank - a.avgRank; });  // highest first

			$scope.bestThemes  = themeList.slice( 0, TOP_N );
			$scope.worstThemes = themeList.splice(-TOP_N).reverse();
			// console.log($scope.bestThemes, $scope.worstThemes);

			$scope.drawBestThemes();
			$scope.drawWorstThemes();

		});
};

// initial load
$scope.loadData();

var reload = $interval( function() {
	$scope.loadData();
	console.log("Reload here");
	}, 60000);

}]);


/*


var MIN_SETS = 12, TOP_N = 8;

// "Twilight Witch's Skirt"  -> "Twilight Witch's"
// "Brewer's Red Shoulder Cape" -> "Brewer Red"
// "Iron Chainkini"          -> "Iron Chainkini"
function themeOf(name) {
  var parts = name.split(' ');
  var first = parts[0].split("'")[0];             // strip the possessive from word 1
  return parts.length < 2 ? first : first + ' ' + parts[1];
}
function skip(name) {
  return name.indexOf('Hidden ') === 0 || name.indexOf('Illusion') === 0;
}

vm.buildThemes = function () {
  var byTheme = {};

  vm.sets.forEach(function (s) {
    if (!s.eloData || s.eloData.comparisons < 7) return;     // step 1

    var seen = {};                                            // step 2: once per set
    Object.keys(s.itemNames).forEach(function (name) {
      if (!skip(name)) seen[themeOf(name)] = true;
    });
    Object.keys(seen).forEach(function (t) {                  // step 3
      (byTheme[t] = byTheme[t] || []).push(s.eloData.rating);
    });
  });

  var list = Object.keys(byTheme)                             // step 4
    .filter(function (t) { return byTheme[t].length >= MIN_SETS; })
    .map(function (t) {
      var r = byTheme[t];
      return {
        name: t.replace("'s", '\u2019s'),
        n: r.length,
        avg: r.reduce(function (a, b) { return a + b; }, 0) / r.length
      };
    })
    .sort(function (a, b) { return b.avg - a.avg; });          // highest first

  vm.bestThemes  = list.slice(0, TOP_N);
  vm.worstThemes = list.slice(-TOP_N).reverse();               // lowest first
  vm.themeScale  = { min: 1400, max: 1570 };                   // bar range
};

vm.themePct = function (avg) {
  var s = vm.themeScale;
  return Math.max(2, Math.min(100, (avg - s.min) / (s.max - s.min) * 100));
};
// call vm.buildThemes() once, after vm.sets is built

*/