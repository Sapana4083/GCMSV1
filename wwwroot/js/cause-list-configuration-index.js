// @ts-nocheck
        $(document).ready(function() {

            // Select / Unselect all
            $("#selectAll").on("change", function() {
                $(".row-check").prop("checked", $(this).prop("checked"));
            });

            // If individual checkbox unchecked
            $(document).on("change", ".row-check", function() {

                if (!$(this).prop("checked")) {
                    $("#selectAll").prop("checked", false);
                }

                if ($(".row-check:checked").length === $(".row-check").length) {
                    $("#selectAll").prop("checked", true);
                }

            });

            // New button
            $("#btnNew").on("click", function() {
                $("#causeListForm")[0].reset();
                $(".row-check").prop("checked", false);
                $("#selectAll").prop("checked", false);
            });

        });

        $("#btnPrint").click(function() {
            window.print();
        });

        $("#btnExcel").click(function() {
            let table = document.getElementById("tblCauseListRows");
            let html = table.outerHTML;
            let url = 'data:application/vnd.ms-excel,' + encodeURIComponent(html);
            let a = document.createElement('a');
            a.href = url;
            a.download = 'CauseListConfiguration.xls';
            a.click();
        });

    